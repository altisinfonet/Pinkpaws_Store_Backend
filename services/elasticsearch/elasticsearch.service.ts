import * as dotenv from "dotenv";
dotenv.config();
import { esClient } from "../../config/elasticsearch.config";
import prisma from "../../util/prisma_client";

async function indexAllProducts() {
    try {
        const products = await prisma.product.findMany({
            where: {
                deleted_at: false,
                status_id: 1,
                OR: [
                    {
                        productTerms: {
                            none: {
                                attribute: {
                                    slug: "brand"
                                }
                            }
                        }
                    },
                    {
                        productTerms: {
                            some: {
                                attribute: {
                                    slug: "brand"
                                },
                                term: {
                                    status_id: 1
                                }
                            }
                        }
                    }
                ]
                // total_stock_quantity: { gt: 0 }
            },
            include: {
                categories: true,
                productTerms: { include: { term: true } }
            }
        });

        const bulkData = [];

        const normalize = (v: any) =>
            Array.isArray(v)
                ? v.filter(Boolean).map(s => s.toString().trim().toLowerCase())
                : v?.toString().trim().toLowerCase();

        for (const p of products) {
            const brandTerms = p.productTerms.filter(t => Number(t.attribute_id) === 1);
            const brand = brandTerms.map(t => ({
                id: Number(t.term_id),
                name: normalize(t.term.name)
            }));

            const breedTerms = p.productTerms.filter(t => Number(t.attribute_id) === 2);
            const breed = breedTerms.map(t => ({
                id: Number(t.term_id),
                name: normalize(t.term.name)
            }));

            const packsizeTerms = p.productTerms.filter(t => Number(t.attribute_id) === 3);
            const packsize = packsizeTerms.map(t => ({
                id: Number(t.term_id),
                name: normalize(t.term.name)
            }));


            const categories = (p.categories || []).map(c => ({
                id: Number(c.id),
                name: normalize(c.name)
            }));

            const brand_id = [
                ...brand.map(b => Number(b.id)),
                // ...breed.map(b => Number(b.id)),
                // ...packsize.map(p => Number(p.id))
            ];

            const searchKeywords = normalize([
                p.name,
                ...brand.map(b => b.name),
                ...breed.map(b => b.name),
                ...categories.map(c => c.name)
            ]);


            const payload = {
                product_id: String(p.id),
                name: normalize(p.name),
                brand,
                breed,
                packsize,
                category: categories,
                brand_id,
                total_stock_quantity: p.total_stock_quantity,
                max_price: Number(p.max_price),
                min_price: Number(p.min_price),
                date_created: p.date_created,
                search_keywords: searchKeywords
            };


            bulkData.push({
                index: { _index: "products", _id: String(p.id) }
            });

            bulkData.push(payload);
        }

        await esClient.indices.delete({ index: "products" }, { ignore: [404] });

        await esClient.indices.create({
            index: "products",
            body: {
                settings: {
                    analysis: {
                        normalizer: {
                            lowercase_normalizer: {
                                type: "custom",
                                filter: ["lowercase"]
                            }
                        },
                        analyzer: {
                            keyword_lowercase: {
                                type: "custom",
                                tokenizer: "keyword",
                                filter: ["lowercase"]
                            }
                        }
                    }
                },
                mappings: {
                    properties: {
                        name: {
                            type: "text",
                            analyzer: "standard",

                            fields: {
                                exact: {
                                    type: "keyword",
                                    normalizer: "lowercase_normalizer"
                                }
                            }
                        },
                        brand: {
                            type: "nested",
                            properties: {
                                id: { type: "integer" },
                                name: { type: "text", analyzer: "standard" }
                            }
                        },
                        breed: {
                            type: "nested",
                            properties: {
                                id: { type: "integer" },
                                name: { type: "text", analyzer: "standard" }
                            }
                        },
                        packsize: {
                            type: "nested",
                            properties: {
                                id: { type: "integer" },
                                name: { type: "text", analyzer: "standard" }
                            }
                        },
                        category: {
                            type: "nested",
                            properties: {
                                id: { type: "integer" },
                                name: { type: "text", analyzer: "standard" }
                            }
                        },
                        search_keywords: {
                            type: "text",
                            analyzer: "standard"
                        }
                    }
                }

            }
        });

        if (bulkData.length > 0) {
            await esClient.bulk({ body: bulkData });
            await esClient.indices.refresh({ index: "products" });
        }

        console.log(`Indexed ${bulkData.length / 2} docs successfully.`);
    } catch (error) {
        console.error("Indexing Error:", error);
    }
}

async function indexCategoryBrandRanking() {
    try {
        console.log("Fetching category brand ranking records...");

        const rows = await prisma.categoryBrandRanking.findMany({
            select: {
                id: true,
                category_id: true,
                brand_term_id: true,
                rank: true
            }
        });

        if (!rows.length) {
            console.log("No ranking records found.");
            return;
        }

        const bulkData: any[] = [];

        for (const r of rows) {
            const payload = {
                id: Number(r.id),
                category_id: Number(r.category_id),
                brand_term_id: Number(r.brand_term_id),
                rank: Number(r.rank),
                category_brand_key: `${r.category_id}_${r.brand_term_id}`
            };

            bulkData.push({
                index: { _index: "category_brand_ranking", _id: String(r.id) }
            });

            bulkData.push(payload);
        }

        await esClient.indices.delete({ index: "category_brand_ranking" }, { ignore: [404] });

        await esClient.indices.create({
            index: "category_brand_ranking",
            body: {
                settings: {
                    analysis: {
                        normalizer: {
                            lowercase_normalizer: {
                                type: "custom",
                                filter: ["lowercase"]
                            }
                        }
                    }
                },
                mappings: {
                    properties: {
                        id: { type: "integer" },
                        category_id: { type: "integer" },
                        brand_term_id: { type: "integer" },
                        rank: { type: "integer" },
                        category_brand_key: { type: "keyword" }  // NEW FIELD
                    }
                }
            }
        });

        if (bulkData.length > 0) {
            await esClient.bulk({ body: bulkData });
            await esClient.indices.refresh({ index: "category_brand_ranking" });
        }

        console.log(`Indexed ${bulkData.length / 2} category-brand-ranking records successfully.`);

    } catch (error) {
        console.error("Indexing Error:", error);
    }
}

if (require.main === module) {
    (async () => {
        try {
            await indexAllProducts();
            await indexCategoryBrandRanking();
            console.log("Indexing completed");
            process.exit(0);
        } catch (err) {
            console.error(err);
            process.exit(1);
        }
    })();
}


export { indexAllProducts, indexCategoryBrandRanking };