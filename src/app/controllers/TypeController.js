const ComicModel = require('../models/ComicModel'); // Import ComicModel

class TypeController {
    // [GET] /
    index(req, res) {
        res.render('type', { title: '' });
    }

    // [POST] /api/type
    async callAPI(req, res) {
        const { typeName, page = 1, sortField = 'updatedAt', sortDirection = 'desc' } = req.body; // Lấy thêm sortField và sortDirection
        const perPage = 24; // Số bản ghi mỗi trang, tương ứng với frontend

        try {
            // Lấy dữ liệu từ dtb với sắp xếp
            const data = await ComicModel.getComicsByType(typeName, page, perPage, sortField, sortDirection);

            // Chuẩn bị dữ liệu trả về cho frontend
            const comics = data.comics.map(comic => ({
                _id: comic.apiid,
                slug: comic.slug,
                name: comic.title,
                image: comic.image,
                thumb_url: comic.thumburl,
                chaptersLatest: comic.chapterslatest, // JSONB tự động được parse thành object
                category: comic.categories, // JSONB tự động được parse thành array
                status: comic.status,
                sub_docquyen: comic.subdocquyen,
                updatedAt: comic.updatedat
            }));

            // Giả lập image_comics (từ thumb_url của comics)
            const image_comics = comics.map(comic => comic.thumb_url || '');

            // Giả lập titlePage_type và titlePage_slug
            const titlePage_type = typeName === 'all' ? 'all' : typeName;
            const titlePage_slug = typeName === 'all' ? 'all' : typeName;

            // Trả về dữ liệu cho frontend
            res.json({
                comics,
                image_comics,
                titlePage_type,
                titlePage_slug,
                per_page: data.per_page,
                total_page: data.total_page,
                current_page: data.current_page
            });
        } catch (error) {
            console.error('Error fetching comics from database:', error.message);
            res.status(500).json({ error: 'Lỗi khi lấy dữ liệu truyện từ cơ sở dữ liệu' });
        }
    }
}

module.exports = new TypeController;