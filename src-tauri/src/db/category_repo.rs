use rusqlite::{params, Connection};
use crate::error::AppResult;
use crate::models::{Category, CategoryWithCount};

pub struct CategoryRepository<'a> {
    conn: &'a Connection,
}

impl<'a> CategoryRepository<'a> {
    pub fn new(conn: &'a Connection) -> Self {
        Self { conn }
    }

    pub fn insert_category(&self, category: &Category) -> AppResult<()> {
        self.conn.execute(
            "INSERT INTO categories (id, name, color, sort_order, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5)",
            params![
                category.id,
                category.name,
                category.color,
                category.sort_order,
                category.created_at,
            ],
        )?;
        Ok(())
    }

    pub fn get_category_by_id(&self, id: &str) -> AppResult<Option<Category>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, name, color, sort_order, created_at FROM categories WHERE id = ?1"
        )?;

        let category = stmt.query_row(params![id], |row| {
            Ok(Category {
                id: row.get(0)?,
                name: row.get(1)?,
                color: row.get(2)?,
                sort_order: row.get(3)?,
                created_at: row.get(4)?,
            })
        });

        match category {
            Ok(c) => Ok(Some(c)),
            Err(rusqlite::Error::QueryReturnedNoRows) => Ok(None),
            Err(e) => Err(e.into()),
        }
    }

    pub fn get_all_categories(&self) -> AppResult<Vec<Category>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, name, color, sort_order, created_at FROM categories ORDER BY sort_order, name"
        )?;

        let categories = stmt.query_map([], |row| {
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

    pub fn get_all_categories_with_count(&self) -> AppResult<Vec<CategoryWithCount>> {
        let mut stmt = self.conn.prepare(
            "SELECT c.id, c.name, c.color, c.sort_order, c.created_at, COUNT(mc.music_id) as track_count
             FROM categories c
             LEFT JOIN music_categories mc ON c.id = mc.category_id
             GROUP BY c.id
             ORDER BY c.sort_order, c.name"
        )?;

        let categories = stmt.query_map([], |row| {
            Ok(CategoryWithCount {
                id: row.get(0)?,
                name: row.get(1)?,
                color: row.get(2)?,
                sort_order: row.get(3)?,
                created_at: row.get(4)?,
                track_count: row.get(5)?,
            })
        })?;

        let mut result = Vec::new();
        for cat in categories {
            result.push(cat?);
        }
        Ok(result)
    }

    pub fn update_category(&self, id: &str, name: Option<&str>, color: Option<&str>, sort_order: Option<i32>) -> AppResult<()> {
        let mut updates = Vec::new();
        let mut params_vec: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();

        if let Some(n) = name {
            updates.push("name = ?");
            params_vec.push(Box::new(n.to_string()));
        }

        if let Some(c) = color {
            updates.push("color = ?");
            params_vec.push(Box::new(c.to_string()));
        }

        if let Some(s) = sort_order {
            updates.push("sort_order = ?");
            params_vec.push(Box::new(s));
        }

        if updates.is_empty() {
            return Ok(());
        }

        params_vec.push(Box::new(id.to_string()));

        let sql = format!("UPDATE categories SET {} WHERE id = ?", updates.join(", "));
        let params_refs: Vec<&dyn rusqlite::ToSql> = params_vec.iter().map(|p| p.as_ref()).collect();
        self.conn.execute(&sql, params_refs.as_slice())?;

        Ok(())
    }

    pub fn delete_category(&self, id: &str) -> AppResult<()> {
        self.conn.execute("DELETE FROM categories WHERE id = ?1", params![id])?;
        Ok(())
    }

    pub fn assign_categories_to_music(&self, music_ids: &[String], category_ids: &[String]) -> AppResult<()> {
        for music_id in music_ids {
            for category_id in category_ids {
                self.conn.execute(
                    "INSERT OR IGNORE INTO music_categories (music_id, category_id) VALUES (?1, ?2)",
                    params![music_id, category_id],
                )?;
            }
        }
        Ok(())
    }

    pub fn remove_categories_from_music(&self, music_id: &str, category_ids: &[String]) -> AppResult<()> {
        for category_id in category_ids {
            self.conn.execute(
                "DELETE FROM music_categories WHERE music_id = ?1 AND category_id = ?2",
                params![music_id, category_id],
            )?;
        }
        Ok(())
    }

    pub fn remove_all_categories_from_music(&self, music_id: &str) -> AppResult<()> {
        self.conn.execute(
            "DELETE FROM music_categories WHERE music_id = ?1",
            params![music_id],
        )?;
        Ok(())
    }

    pub fn set_music_categories(&self, music_id: &str, category_ids: &[String]) -> AppResult<()> {
        // Remove all existing categories
        self.remove_all_categories_from_music(music_id)?;

        // Add new categories
        for category_id in category_ids {
            self.conn.execute(
                "INSERT INTO music_categories (music_id, category_id) VALUES (?1, ?2)",
                params![music_id, category_id],
            )?;
        }
        Ok(())
    }
}
