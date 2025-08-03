const pool = require('../config/database'); // Kết nối đến cơ sở dữ liệu

class ComicModel {
    /**
     * Kiểm tra xem truyện đã tồn tại trong bảng Comics chưa
     * @param {string} slug - Slug của truyện
     * @param {string} typeName - Loại truyện
     * @returns {Promise<boolean>} - Trả về true nếu đã tồn tại, ngược lại false
     */
    static async isComicExist(slug, typeName) {
        try {
            const result = await pool.query(
                `SELECT * 
                 FROM Comics 
                 WHERE Slug = $1 AND TypeName = $2`,
                [slug, typeName]
            );
            return result.rows.length > 0; // Nếu có bản ghi, trả về true
        } catch (err) {
            console.error('Lỗi khi kiểm tra truyện:', err);
            throw new Error('Lỗi khi kiểm tra truyện');
        }
    }

    /**
     * Lưu hoặc cập nhật truyện vào bảng Comics
     * @param {Object} comicData - Dữ liệu truyện
     * @param {string} comicData.typeName - Loại truyện
     * @param {string} comicData.slug - Slug của truyện
     * @param {string} comicData.title - Tiêu đề truyện
     * @param {string} comicData.image - URL hình ảnh
     * @param {string} comicData.thumbUrl - Tên file hình ảnh
     * @param {Array} comicData.chaptersLatest - Danh sách chapter mới nhất
     * @param {Array} comicData.categories - Danh sách danh mục
     * @param {string} comicData.status - Trạng thái truyện
     * @param {boolean} comicData.subDocQuyen - Trạng thái độc quyền
     * @param {string} comicData.apiID - ID từ API
     * @param {Date} comicData.updatedAt - Thời gian cập nhật
     */
    static async saveOrUpdateComic(comicData) {
        const {
            typeName,
            slug,
            title,
            image,
            thumbUrl,
            chaptersLatest,
            categories,
            status,
            subDocQuyen,
            apiID,
            updatedAt
        } = comicData;

        try {
            const comicExists = await this.isComicExist(slug, typeName);

            if (comicExists) {
                // Cập nhật truyện nếu đã tồn tại
                await pool.query(
                    `UPDATE Comics 
                     SET Title = $1, Image = $2, ThumbUrl = $3, ChaptersLatest = $4, 
                         Categories = $5, Status = $6, SubDocQuyen = $7, ApiID = $8, 
                         UpdatedAt = $9, LastFetched = CURRENT_TIMESTAMP
                     WHERE Slug = $10 AND TypeName = $11`,
                    [
                        title,
                        image,
                        thumbUrl,
                        JSON.stringify(chaptersLatest),
                        JSON.stringify(categories),
                        status,
                        subDocQuyen,
                        apiID,
                        updatedAt,
                        slug,
                        typeName
                    ]
                );
            } else {
                // Thêm mới truyện
                await pool.query(
                    `INSERT INTO Comics (TypeName, Slug, Title, Image, ThumbUrl, ChaptersLatest, 
                                        Categories, Status, SubDocQuyen, ApiID, UpdatedAt, LastFetched)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, CURRENT_TIMESTAMP)`,
                    [
                        typeName,
                        slug,
                        title,
                        image,
                        thumbUrl,
                        JSON.stringify(chaptersLatest),
                        JSON.stringify(categories),
                        status,
                        subDocQuyen,
                        apiID,
                        updatedAt
                    ]
                );
            }
        } catch (err) {
            console.error('Lỗi khi lưu/cập nhật truyện:', err);
            throw new Error('Lỗi khi lưu/cập nhật truyện');
        }
    }

    /**
     * Lấy danh sách truyện theo typeName
     * @param {string} typeName - Loại truyện
     * @param {number} page - Trang hiện tại
     * @param {number} perPage - Số bản ghi mỗi trang
     * @returns {Promise<Object>} - Danh sách truyện và thông tin phân trang
     */
    static async getComicsByType(typeName, page = 1, perPage = 10) {
        try {
            const offset = (page - 1) * perPage;
            const result = await pool.query(
                `SELECT * FROM Comics WHERE TypeName = $1 
                 ORDER BY UpdatedAt DESC 
                 LIMIT $2 OFFSET $3`,
                [typeName, perPage, offset]
            );
            const totalResult = await pool.query(
                `SELECT COUNT(*) FROM Comics WHERE TypeName = $1`,
                [typeName]
            );
            const totalItems = parseInt(totalResult.rows[0].count);
            const totalPages = Math.ceil(totalItems / perPage);

            return {
                comics: result.rows,
                per_page: perPage,
                total_page: totalPages,
                current_page: page
            };
        } catch (err) {
            console.error('Lỗi khi lấy danh sách truyện:', err);
            throw new Error('Lỗi khi lấy danh sách truyện');
        }
    }
}

module.exports = ComicModel;