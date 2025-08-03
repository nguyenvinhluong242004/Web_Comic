const ComicModel = require('../models/ComicModel'); // Import ComicModel

class TypeController {
    // [GET] /
    index(req, res) {
        res.render('type', { title: '' });
    }

    // [POST] /api/type
    async callAPI(req, res) {
        const { typeName, page = 1 } = req.body; // Lấy typeName và page từ body
        let custom_url = `the-loai/${typeName}`;
        if (typeName === 'all') custom_url = 'danh-sach/truyen-moi';
        const domain_image = 'https://img.otruyenapi.com'; // Thay bằng domain thực tế của bạn

        try {
            // Fetch dữ liệu trang đầu tiên để lấy thông tin phân trang
            const response = await fetch(`https://otruyenapi.com/v1/api/${custom_url}?page=${page}`);
            if (!response.ok) throw new Error('Network response was not ok');
            const data = await response.json();

            const comics = data.data.items;
            const totalItems = data.data.params.pagination.totalItems;
            const perPage = data.data.params.pagination.totalItemsPerPage;
            const totalPages = Math.ceil(totalItems / perPage);

            // Lưu dữ liệu trang đầu tiên vào dtb
            for (const comic of comics) {
                const comicData = {
                    typeName,
                    slug: comic.slug,
                    title: comic.name,
                    image: `${domain_image}/${data.data.seoOnPage.og_image[comics.indexOf(comic)] || ''}`,
                    thumbUrl: comic.thumb_url,
                    chaptersLatest: comic.chaptersLatest || [],
                    categories: comic.category || [],
                    status: comic.status,
                    subDocQuyen: comic.sub_docquyen,
                    apiID: comic._id,
                    updatedAt: comic.updatedAt ? new Date(comic.updatedAt) : new Date()
                };
                await ComicModel.saveOrUpdateComic(comicData);
            }

            // Fetch và lưu dữ liệu từ tất cả các trang
            const fetchPromises = [];
            for (let i = 1; i <= totalPages; i++) {
                fetchPromises.push(
                    fetch(`https://otruyenapi.com/v1/api/${custom_url}?page=${i}`)
                        .then(response => response.json())
                        .then(async data => {
                            const pageComics = data.data.items;
                            for (const comic of pageComics) {
                                const comicData = {
                                    typeName,
                                    slug: comic.slug,
                                    title: comic.name,
                                    image: `${domain_image}/${data.data.seoOnPage.og_image[pageComics.indexOf(comic)] || ''}`,
                                    thumbUrl: comic.thumb_url,
                                    chaptersLatest: comic.chaptersLatest || [],
                                    categories: comic.category || [],
                                    status: comic.status,
                                    subDocQuyen: comic.sub_docquyen,
                                    apiID: comic._id,
                                    updatedAt: comic.updatedAt ? new Date(comic.updatedAt) : new Date()
                                };
                                await ComicModel.saveOrUpdateComic(comicData);
                            }
                            return pageComics; // Trả về dữ liệu để frontend sử dụng
                        })
                );
            }

            // Chờ tất cả các trang được fetch và lưu
            const results = await Promise.allSettled(fetchPromises);
            const allComics = [];
            results.forEach(result => {
                if (result.status === 'fulfilled') {
                    allComics.push(...result.value);
                }
            });

            // Trả về dữ liệu cho frontend
            res.json({
                comics: allComics,
                image_comics: data.data.seoOnPage.og_image,
                titlePage_type: typeName === 'all' ? 'all' : data.data.titlePage,
                titlePage_slug: typeName === 'all' ? 'all' : data.data.type_list,
                per_page: perPage,
                total_page: totalPages,
                current_page: page
            });
        } catch (error) {
            console.error('Error fetching or saving comics:', error.message);
            res.status(500).json({ error: 'Lỗi khi lấy hoặc lưu dữ liệu truyện' });
        }
    }
}

module.exports = new TypeController;