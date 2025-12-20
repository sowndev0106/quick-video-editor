use rusqlite::{params, Connection};
use crate::error::AppResult;
use crate::models::{MusicTrack, Category, PaginatedMusic, MusicFilters};

pub struct MusicRepository<'a> {
    conn: &'a Connection,
}

impl<'a> MusicRepository<'a> {
    pub fn new(conn: &'a Connection) -> Self {
        Self { conn }
    }

    pub fn insert_music(&self, track: &MusicTrack) -> AppResult<()> {
        let waveform_blob: Option<Vec<u8>> = track.waveform_data.as_ref().map(|data| {
            data.iter().flat_map(|f| f.to_le_bytes()).collect()
        });

        self.conn.execute(
            "INSERT INTO music_tracks (id, title, artist, file_path, duration_ms, file_size, sample_rate, bitrate, waveform_data, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
            params![
                track.id,
                track.title,
                track.artist,
                track.file_path,
                track.duration_ms,
                track.file_size,
                track.sample_rate,
                track.bitrate,
                waveform_blob,
                track.created_at,
                track.updated_at,
            ],
        )?;
        Ok(())
    }

    pub fn insert_music_batch(&self, tracks: &[MusicTrack]) -> AppResult<usize> {
        let mut inserted = 0;
        for track in tracks {
            match self.insert_music(track) {
                Ok(_) => inserted += 1,
                Err(e) => {
                    tracing::warn!("Failed to insert track {}: {}", track.id, e);
                }
            }
        }
        Ok(inserted)
    }

    pub fn get_music_by_id(&self, id: &str) -> AppResult<Option<MusicTrack>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, title, artist, file_path, duration_ms, file_size, sample_rate, bitrate, waveform_data, created_at, updated_at
             FROM music_tracks WHERE id = ?1"
        )?;

        let track = stmt.query_row(params![id], |row| {
            let waveform_blob: Option<Vec<u8>> = row.get(8)?;
            let waveform_data = waveform_blob.map(|blob| {
                blob.chunks_exact(4)
                    .map(|chunk| f32::from_le_bytes(chunk.try_into().unwrap()))
                    .collect()
            });

            Ok(MusicTrack {
                id: row.get(0)?,
                title: row.get(1)?,
                artist: row.get(2)?,
                file_path: row.get(3)?,
                duration_ms: row.get(4)?,
                file_size: row.get(5)?,
                sample_rate: row.get(6)?,
                bitrate: row.get(7)?,
                waveform_data,
                categories: Vec::new(), // Will be filled later
                created_at: row.get(9)?,
                updated_at: row.get(10)?,
            })
        });

        match track {
            Ok(mut t) => {
                t.categories = self.get_music_categories(&t.id)?;
                Ok(Some(t))
            }
            Err(rusqlite::Error::QueryReturnedNoRows) => Ok(None),
            Err(e) => Err(e.into()),
        }
    }

    pub fn get_all_music(&self, page: i64, per_page: i64, filters: &MusicFilters) -> AppResult<PaginatedMusic> {
        let offset = (page - 1) * per_page;

        // Build WHERE clause
        let mut conditions = Vec::new();
        let mut params_vec: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();

        if let Some(search) = &filters.search {
            if !search.is_empty() {
                conditions.push("(title LIKE ? OR artist LIKE ?)".to_string());
                let search_pattern = format!("%{}%", search);
                params_vec.push(Box::new(search_pattern.clone()));
                params_vec.push(Box::new(search_pattern));
            }
        }

        if let Some(duration_min) = filters.duration_min {
            conditions.push("duration_ms >= ?".to_string());
            params_vec.push(Box::new(duration_min));
        }

        if let Some(duration_max) = filters.duration_max {
            conditions.push("duration_ms <= ?".to_string());
            params_vec.push(Box::new(duration_max));
        }

        // Category filter
        if let Some(category_ids) = &filters.category_ids {
            if !category_ids.is_empty() {
                let mode = filters.category_filter_mode.as_deref().unwrap_or("OR");
                let placeholders: Vec<String> = category_ids.iter().map(|_| "?".to_string()).collect();

                if mode == "AND" {
                    // All categories must match
                    conditions.push(format!(
                        "id IN (SELECT music_id FROM music_categories WHERE category_id IN ({}) GROUP BY music_id HAVING COUNT(DISTINCT category_id) = ?)",
                        placeholders.join(",")
                    ));
                    for cat_id in category_ids {
                        params_vec.push(Box::new(cat_id.clone()));
                    }
                    params_vec.push(Box::new(category_ids.len() as i64));
                } else {
                    // Any category matches (OR)
                    conditions.push(format!(
                        "id IN (SELECT music_id FROM music_categories WHERE category_id IN ({}))",
                        placeholders.join(",")
                    ));
                    for cat_id in category_ids {
                        params_vec.push(Box::new(cat_id.clone()));
                    }
                }
            }
        }

        let where_clause = if conditions.is_empty() {
            String::new()
        } else {
            format!("WHERE {}", conditions.join(" AND "))
        };

        // Sort - convert camelCase to snake_case for database column names
        let sort_by_input = filters.sort_by.as_deref().unwrap_or("createdAt");
        let sort_by = match sort_by_input {
            "createdAt" => "created_at",
            "updatedAt" => "updated_at",
            "duration" | "durationMs" => "duration_ms",
            "fileSize" => "file_size",
            "sampleRate" => "sample_rate",
            other => other, // title, artist, etc. are the same
        };
        let sort_order = filters.sort_order.as_deref().unwrap_or("desc");
        let order_clause = format!("ORDER BY {} {}", sort_by, sort_order.to_uppercase());

        // Count total
        let count_sql = format!("SELECT COUNT(*) FROM music_tracks {}", where_clause);
        let total: i64 = {
            let mut stmt = self.conn.prepare(&count_sql)?;
            let params_refs: Vec<&dyn rusqlite::ToSql> = params_vec.iter().map(|p| p.as_ref()).collect();
            stmt.query_row(params_refs.as_slice(), |row| row.get(0))?
        };

        // Get paginated results
        let select_sql = format!(
            "SELECT id, title, artist, file_path, duration_ms, file_size, sample_rate, bitrate, waveform_data, created_at, updated_at
             FROM music_tracks {} {} LIMIT ? OFFSET ?",
            where_clause, order_clause
        );

        params_vec.push(Box::new(per_page));
        params_vec.push(Box::new(offset));

        let mut stmt = self.conn.prepare(&select_sql)?;
        let params_refs: Vec<&dyn rusqlite::ToSql> = params_vec.iter().map(|p| p.as_ref()).collect();

        let tracks_iter = stmt.query_map(params_refs.as_slice(), |row| {
            let waveform_blob: Option<Vec<u8>> = row.get(8)?;
            let waveform_data = waveform_blob.map(|blob| {
                blob.chunks_exact(4)
                    .map(|chunk| f32::from_le_bytes(chunk.try_into().unwrap()))
                    .collect()
            });

            Ok(MusicTrack {
                id: row.get(0)?,
                title: row.get(1)?,
                artist: row.get(2)?,
                file_path: row.get(3)?,
                duration_ms: row.get(4)?,
                file_size: row.get(5)?,
                sample_rate: row.get(6)?,
                bitrate: row.get(7)?,
                waveform_data,
                categories: Vec::new(),
                created_at: row.get(9)?,
                updated_at: row.get(10)?,
            })
        })?;

        let mut tracks = Vec::new();
        for track in tracks_iter {
            let mut t = track?;
            t.categories = self.get_music_categories(&t.id)?;
            tracks.push(t);
        }

        let total_pages = (total + per_page - 1) / per_page;

        Ok(PaginatedMusic {
            data: tracks,
            total,
            page,
            per_page,
            total_pages,
        })
    }

    pub fn get_random_music(&self, count: u32, category_ids: Option<Vec<String>>, exclude_ids: Option<Vec<String>>) -> AppResult<Vec<MusicTrack>> {
        let mut conditions = Vec::new();
        let mut params_vec: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();

        if let Some(exclude) = exclude_ids {
            if !exclude.is_empty() {
                let placeholders: Vec<String> = exclude.iter().map(|_| "?".to_string()).collect();
                conditions.push(format!("id NOT IN ({})", placeholders.join(",")));
                for id in exclude {
                    params_vec.push(Box::new(id));
                }
            }
        }

        if let Some(cat_ids) = category_ids {
            if !cat_ids.is_empty() {
                let placeholders: Vec<String> = cat_ids.iter().map(|_| "?".to_string()).collect();
                conditions.push(format!(
                    "id IN (SELECT music_id FROM music_categories WHERE category_id IN ({}))",
                    placeholders.join(",")
                ));
                for cat_id in cat_ids {
                    params_vec.push(Box::new(cat_id));
                }
            }
        }

        let where_clause = if conditions.is_empty() {
            String::new()
        } else {
            format!("WHERE {}", conditions.join(" AND "))
        };

        params_vec.push(Box::new(count as i64));

        let sql = format!(
            "SELECT id, title, artist, file_path, duration_ms, file_size, sample_rate, bitrate, waveform_data, created_at, updated_at
             FROM music_tracks {} ORDER BY RANDOM() LIMIT ?",
            where_clause
        );

        let mut stmt = self.conn.prepare(&sql)?;
        let params_refs: Vec<&dyn rusqlite::ToSql> = params_vec.iter().map(|p| p.as_ref()).collect();

        let tracks_iter = stmt.query_map(params_refs.as_slice(), |row| {
            let waveform_blob: Option<Vec<u8>> = row.get(8)?;
            let waveform_data = waveform_blob.map(|blob| {
                blob.chunks_exact(4)
                    .map(|chunk| f32::from_le_bytes(chunk.try_into().unwrap()))
                    .collect()
            });

            Ok(MusicTrack {
                id: row.get(0)?,
                title: row.get(1)?,
                artist: row.get(2)?,
                file_path: row.get(3)?,
                duration_ms: row.get(4)?,
                file_size: row.get(5)?,
                sample_rate: row.get(6)?,
                bitrate: row.get(7)?,
                waveform_data,
                categories: Vec::new(),
                created_at: row.get(9)?,
                updated_at: row.get(10)?,
            })
        })?;

        let mut tracks = Vec::new();
        for track in tracks_iter {
            let mut t = track?;
            t.categories = self.get_music_categories(&t.id)?;
            tracks.push(t);
        }

        Ok(tracks)
    }

    pub fn delete_music(&self, id: &str) -> AppResult<()> {
        self.conn.execute("DELETE FROM music_tracks WHERE id = ?1", params![id])?;
        Ok(())
    }

    pub fn delete_music_batch(&self, ids: &[String]) -> AppResult<()> {
        for id in ids {
            self.delete_music(id)?;
        }
        Ok(())
    }

    pub fn get_music_categories(&self, music_id: &str) -> AppResult<Vec<Category>> {
        let mut stmt = self.conn.prepare(
            "SELECT c.id, c.name, c.color, c.sort_order, c.created_at
             FROM categories c
             JOIN music_categories mc ON c.id = mc.category_id
             WHERE mc.music_id = ?1
             ORDER BY c.sort_order, c.name"
        )?;

        let categories = stmt.query_map(params![music_id], |row| {
            Ok(Category {
                id: row.get(0)?,
                name: row.get(1)?,
                color: row.get(2)?,
                sort_order: row.get(3)?,
                created_at: row.get(4)?,
            })
        })?;

        let mut result = Vec::new();
        for cat in categories {
            result.push(cat?);
        }
        Ok(result)
    }

    pub fn update_waveform(&self, id: &str, waveform_data: &[f32]) -> AppResult<()> {
        let blob: Vec<u8> = waveform_data.iter().flat_map(|f| f.to_le_bytes()).collect();
        self.conn.execute(
            "UPDATE music_tracks SET waveform_data = ?1, updated_at = CURRENT_TIMESTAMP WHERE id = ?2",
            params![blob, id],
        )?;
        Ok(())
    }
}
