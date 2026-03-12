import prisma from "./prisma_client";
import fs from "fs-extra";
import { createHmac } from 'crypto';
import axios from "axios";

const generateRandomUsername = ({ f, l }: { f: string, l: string }) => {
    let username = '';
    for (let i = 0; i < 7; i++) {
        username += Math.floor(Math.random() * 10); // Generates a random digit (0-9)
    }

    let first = `${f}`.trim();
    let last = `${l}`.trim();

    return `${first}${last}_${username}`;
}

const generateUsername = (f_name: string, l_name: string) => {
    let username = '';
    for (let i = 0; i < 7; i++) {
        username += Math.floor(Math.random() * 10);
    }
    if (f_name !== '' && l_name !== '') {
        return `${f_name}${l_name}_${username}`;
    } else {
        return `user_${username}`;
    }
}

// const generateOTP = () => {
//     let otp = '';
//     for (let i = 0; i < 4; i++) {
//         otp += Math.floor(Math.random() * 10); // Generates a random digit (0-9)
//     }
//     return process.env.OTP_SMS_SEND === "true" ? otp : '1111';
// }
const generateOTP = () => {
    let otp = '';
    otp += Math.floor(Math.random() * 9) + 1;
    for (let i = 1; i < 4; i++) {
        otp += Math.floor(Math.random() * 10);
    }
    return process.env.OTP_SMS_SEND === "true" ? `${otp}` : '1111';
}

const updatedData = (userData: any) => {
    const update = JSON.stringify(userData, (_key, value) => {
        return typeof value === 'bigint' ? value = value.toString() : value
    });
    return JSON.parse(update);
}

function aiPlural(amount: number, singular: string = '', plural: string = 's') {
    if (amount === 1) {
        return singular;
    }
    return plural;
}

function staticFalse() {
    return {
        "success": false,
        "data": null
    }
}


async function getStatusIdWithName(name: string) {
    try {
        const res = await prisma.status.findFirst({
            where: {
                title: name
            },
            select: {
                id: true
            }
        });
        return res?.id;
    } catch (error) {
        return error
    }
}


function getStaticHomeResults(): any {
    if (process.env.HOME_STATIC === "true") {
        return {
            "success": true,
            "massage": "Home Page Static",
            "data": {
                "id": "1",
                "title": "Home",
                "slug": "home",
                "description": "home description",
                "home_banners": [
                    {
                        "id": "1",
                        "large_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/04296f2a-43a9-41ec-b381-baa5568f2fdf-.jpg",
                        "medium_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/8d39e208-62fb-45be-b91c-9db36d3debbe-.jpg",
                        "small_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/da198da2-7482-4e62-b59f-f211ca7a37cd-.jpg"
                    },
                    {
                        "id": "2",
                        "large_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/51b92cad-3ec1-4a2d-95dd-61149cce917e-.jpg",
                        "medium_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/cb94e29c-56f7-4f2e-8e6e-25e6a9110eb6-.jpg",
                        "small_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/a8cb4b47-67d3-46f2-bb34-4d017fe6f681-.jpg"
                    },
                    {
                        "id": "3",
                        "large_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/c08ac833-fbf9-49cb-ba50-372c4ba4e198-.jpg",
                        "medium_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/757148f7-616d-4cd0-adf3-161763047bd5-.jpg",
                        "small_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/525cd2d5-639e-4332-83f1-efe97d97962b-.jpg"
                    },
                    {
                        "id": "4",
                        "large_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/4ecb010c-10a2-440b-a1cc-bc8180727f56-.jpg",
                        "medium_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/08561883-d721-4186-aed3-f8052fe953b6-.jpg",
                        "small_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/b99c733d-a4a4-417e-8e08-d0710508a555-.jpg"
                    }
                ],
                "features_section": [
                    {
                        "id": "1",
                        "title": "",
                        "sub_title": "Featured Products",
                        "description": "Our wide range of high-quality pet food from the best global brands is available at affordable price points.",
                        "products": [
                            {
                                "id": "1156",
                                "name": "ROYAL CANIN - LABRADOR ADULT",
                                "price": 2850,
                                "sale_price": "2508",
                                "slug": "royal-canin-labrador-adult",
                                "variations": [
                                    {
                                        "id": "883"
                                    },
                                    {
                                        "id": "884"
                                    }
                                ],
                                "images": [
                                    {
                                        "name": "LabradorRetrieverAdult-1",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1156/LabradorRetrieverAdult-1.webp"
                                    },
                                    {
                                        "name": "LabradorRetrieverAdult-1",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1156/LabradorRetrieverAdult-1.webp"
                                    },
                                    {
                                        "name": "LabradorRetrieverAdult-8",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1156/LabradorRetrieverAdult-8.webp"
                                    },
                                    {
                                        "name": "LabradorRetrieverAdult-4",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1156/LabradorRetrieverAdult-4.webp"
                                    },
                                    {
                                        "name": "LabradorRetrieverAdult-3",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1156/LabradorRetrieverAdult-3.webp"
                                    },
                                    {
                                        "name": "LabradorRetrieverAdult-6",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1156/LabradorRetrieverAdult-6.webp"
                                    },
                                    {
                                        "name": "LabradorRetrieverAdult-7",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1156/LabradorRetrieverAdult-7.webp"
                                    }
                                ]
                            },
                            {
                                "id": "1160",
                                "name": "Royal Canin - Fit 32",
                                "price": 400,
                                "sale_price": "350",
                                "slug": "royal-canin-fit-32",
                                "variations": [
                                    {
                                        "id": "889"
                                    },
                                    {
                                        "id": "890"
                                    },
                                    {
                                        "id": "891"
                                    }
                                ],
                                "images": [
                                    {
                                        "name": "Fit32-1_84333bc7-0571-4c30-b9a6-70d5d90bec17",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1160/Fit32-1_84333bc7-0571-4c30-b9a6-70d5d90bec17.webp"
                                    },
                                    {
                                        "name": "Fit32-1_84333bc7-0571-4c30-b9a6-70d5d90bec17",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1160/Fit32-1_84333bc7-0571-4c30-b9a6-70d5d90bec17.webp"
                                    },
                                    {
                                        "name": "Fit32-9",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1160/Fit32-9.webp"
                                    },
                                    {
                                        "name": "Fit32-4",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1160/Fit32-4.webp"
                                    },
                                    {
                                        "name": "Fit32-5",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1160/Fit32-5.webp"
                                    }
                                ]
                            },
                            {
                                "id": "1168",
                                "name": "ROYAL CANIN - GOLDEN RETRIEVER ADULT",
                                "price": 2950,
                                "sale_price": "2596",
                                "slug": "royal-canin-golden-retriever-adult",
                                "variations": [
                                    {
                                        "id": "898"
                                    },
                                    {
                                        "id": "899"
                                    }
                                ],
                                "images": [
                                    {
                                        "name": "GoldenRetrieverAdult-1",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1168/GoldenRetrieverAdult-1.webp"
                                    },
                                    {
                                        "name": "GoldenRetrieverAdult-1",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1168/GoldenRetrieverAdult-1.webp"
                                    },
                                    {
                                        "name": "_MG_8247",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1168/MG_8247.jpg"
                                    },
                                    {
                                        "name": "GoldenRetrieverAdult-8",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1168/GoldenRetrieverAdult-8.webp"
                                    },
                                    {
                                        "name": "GoldenRetrieverAdult-4",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1168/GoldenRetrieverAdult-4.webp"
                                    },
                                    {
                                        "name": "GoldenRetrieverAdult-3",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1168/GoldenRetrieverAdult-3.webp"
                                    },
                                    {
                                        "name": "GoldenRetrieverAdult-6",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1168/GoldenRetrieverAdult-6.webp"
                                    }
                                ]
                            },
                            {
                                "id": "1169",
                                "name": "Royal Canin - Kitten 36",
                                "price": 450,
                                "sale_price": "396",
                                "slug": "royal-canin-kitten-36",
                                "variations": [
                                    {
                                        "id": "900"
                                    },
                                    {
                                        "id": "901"
                                    }
                                ],
                                "images": [
                                    {
                                        "name": "petmall-t10-2610-1-kitten_37c4af977baa4ab6b1418d87d7a39b1f_master",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1169/petmall-t10-2610-1-kitten_37c4af977baa4ab6b1418d87d7a39b1f_master.webp"
                                    },
                                    {
                                        "name": "petmall-t10-2610-1-kitten_37c4af977baa4ab6b1418d87d7a39b1f_master",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1169/petmall-t10-2610-1-kitten_37c4af977baa4ab6b1418d87d7a39b1f_master.webp"
                                    },
                                    {
                                        "name": "Kitten-9",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1169/Kitten-9.webp"
                                    },
                                    {
                                        "name": "Kitten-4",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1169/Kitten-4.webp"
                                    },
                                    {
                                        "name": "Kitten-7",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1169/Kitten-7.webp"
                                    },
                                    {
                                        "name": "Kitten-8",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1169/Kitten-8.webp"
                                    },
                                    {
                                        "name": "Kitten-6",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1169/Kitten-6.webp"
                                    }
                                ]
                            },
                            {
                                "id": "1171",
                                "name": "ROYAL CANIN - GIANT ADULT",
                                "price": 3250,
                                "sale_price": "2762",
                                "slug": "royal-canin-giant-adult",
                                "variations": [
                                    {
                                        "id": "903"
                                    }
                                ],
                                "images": [
                                    {
                                        "name": "81gM2P0ChNL._SL1500_",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1171/81gM2P0ChNL._SL1500_-4.jpg"
                                    },
                                    {
                                        "name": "1_45725028-1366-43ab-980d-4a40a6a01033_1080x1080_1_1800x1800",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1171/1_45725028-1366-43ab-980d-4a40a6a01033_1080x1080_1_1800x1800.webp"
                                    },
                                    {
                                        "name": "Capture",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1171/Capture-39.jpg"
                                    },
                                    {
                                        "name": "81QiSZMhBUL._SL1500_",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1171/81QiSZMhBUL._SL1500_-2.jpg"
                                    },
                                    {
                                        "name": "715Q1LiKrvL._SL1500_",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1171/715Q1LiKrvL._SL1500_.jpg"
                                    },
                                    {
                                        "name": "71dAp-+A1ZL._SL1500_",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1171/71dAp-A1ZL._SL1500_.jpg"
                                    }
                                ]
                            },
                            {
                                "id": "1174",
                                "name": "Royal Canin - Maxi Adult",
                                "price": 900,
                                "sale_price": "792",
                                "slug": "royal-canin-maxi-adult",
                                "variations": [
                                    {
                                        "id": "907"
                                    },
                                    {
                                        "id": "908"
                                    },
                                    {
                                        "id": "909"
                                    },
                                    {
                                        "id": "910"
                                    }
                                ],
                                "images": [
                                    {
                                        "name": "MaxiAdult-1",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1174/MaxiAdult-1.webp"
                                    },
                                    {
                                        "name": "MaxiAdult-1",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1174/MaxiAdult-1.webp"
                                    },
                                    {
                                        "name": "MaxiAdult-4",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1174/MaxiAdult-4.webp"
                                    },
                                    {
                                        "name": "MaxiAdult-8",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1174/MaxiAdult-8.webp"
                                    },
                                    {
                                        "name": "MaxiAdult-3",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1174/MaxiAdult-3.webp"
                                    },
                                    {
                                        "name": "MaxiAdult-7",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1174/MaxiAdult-7.webp"
                                    },
                                    {
                                        "name": "MaxiAdult-2",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1174/MaxiAdult-2.webp"
                                    }
                                ]
                            },
                            {
                                "id": "1175",
                                "name": "Royal Canin - Rottweiler Puppy",
                                "price": 3050,
                                "sale_price": "",
                                "slug": "royal-canin-rottweiler-puppy",
                                "variations": [
                                    {
                                        "id": "911"
                                    }
                                ],
                                "images": [
                                    {
                                        "name": "81gM2P0ChNL._SL1500_",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1175/81gM2P0ChNL._SL1500_.jpg"
                                    },
                                    {
                                        "name": "RottweilerPuppy-1",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1175/RottweilerPuppy-1.webp"
                                    },
                                    {
                                        "name": "RottweilerPuppy-8",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1175/RottweilerPuppy-8.webp"
                                    },
                                    {
                                        "name": "RottweilerPuppy-5",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1175/RottweilerPuppy-5.webp"
                                    },
                                    {
                                        "name": "RottweilerPuppy-2",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1175/RottweilerPuppy-2.webp"
                                    },
                                    {
                                        "name": "RottweilerPuppy-4",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1175/RottweilerPuppy-4.webp"
                                    },
                                    {
                                        "name": "RottweilerPuppy-3",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1175/RottweilerPuppy-3.webp"
                                    }
                                ]
                            },
                            {
                                "id": "1178",
                                "name": "Royal Canin - Cocker Adult",
                                "price": 3000,
                                "sale_price": null,
                                "slug": "royal-canin-cocker-adult",
                                "variations": [],
                                "images": [
                                    {
                                        "name": "CockerAdult-1_8278830a-97a5-4e30-9810-640228c18bc8",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1178/CockerAdult-1_8278830a-97a5-4e30-9810-640228c18bc8.webp"
                                    },
                                    {
                                        "name": "CockerAdult-1_8278830a-97a5-4e30-9810-640228c18bc8",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1178/CockerAdult-1_8278830a-97a5-4e30-9810-640228c18bc8.webp"
                                    },
                                    {
                                        "name": "CockerAdult-3",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1178/CockerAdult-3.webp"
                                    },
                                    {
                                        "name": "CockerAdult-7",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1178/CockerAdult-7.webp"
                                    },
                                    {
                                        "name": "CockerAdult-5",
                                        "src": "https://pinkstore.altisinfonet.in/rest/uploads/products/1178/CockerAdult-5.webp"
                                    }
                                ]
                            }
                        ]
                    }
                ],
                "best_seller_banners": [
                    {
                        "id": "4",
                        "large_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/seller_banner/b692eadf-86bd-4fa6-8ac3-4b170b78955d-.jpg",
                        "medium_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/seller_banner/4206c330-7d04-4810-bbc2-8c78dd681aa9-.jpg",
                        "small_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/seller_banner/c1ecf948-1ee5-4479-9b89-e7244ce12303-.jpg"
                    },
                    {
                        "id": "3",
                        "large_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/seller_banner/979a52e7-5ec6-4be1-b6e4-6f170cfeb304-.jpg",
                        "medium_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/seller_banner/c2b35ccb-88e5-4fa5-9479-1540f15a2a83-.jpg",
                        "small_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/seller_banner/f9c4bf3a-c0f2-4fe7-8594-9884edad1856-.jpg"
                    }
                ],
                "page_metas": [
                    {
                        "id": "1",
                        "key": "explore_categories",
                        "value": "{\"title\":\"Trusted By All Pet Parents\",\"sub_title\":\"Explore More Categories\",\"description\":\"\"}"
                    },
                    {
                        "id": "2",
                        "key": "recommends",
                        "value": "{\"title\":\"Exclusive Products\",\"sub_title\":\"PinkPaws Recommends\",\"description\":\"We offer a range of premium quality pet care products from the finest brands in the world at affordable costs.\"}"
                    },
                    {
                        "id": "3",
                        "key": "popular_brand",
                        "value": "{\"title\":\"Trusted By All Pet\",\"sub_title\":\"Popular Food Brands\",\"description\":\"Our wide range of high-quality pet food from the best global brands is available at affordable price points.\"}"
                    }
                ],
                "diff_leases": [
                    {
                        "id": "1",
                        "title": "",
                        "sub_title": "Fun ways to keep your pets busy",
                        "description": "We offer a range of premium quality pet care products from the finest brands in the world at affordable costs.",
                        "categories": [
                            {
                                "id": "44",
                                "name": "FEEDERS",
                                "slug": "feeders-bowls"
                            },
                            {
                                "id": "25",
                                "name": "Cat Treat",
                                "slug": "cat-treat",
                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/TreatesCat.png"
                            },
                            {
                                "id": "109",
                                "name": "TREATS",
                                "slug": "treats",
                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/DogTreats.png"
                            },
                            {
                                "id": "24",
                                "name": "Cat Toys",
                                "slug": "cat-toys",
                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/CatToys.png"
                            },
                            {
                                "id": "38",
                                "name": "DOG TOYS",
                                "slug": "dog-toys",
                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/Dogtoys.png"
                            }
                        ]
                    }
                ],
                "explore_categories_lists": [
                    {
                        "id": "42",
                        "name": "Dry Food",
                        "slug": "dry-dog-food",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/DryFood.png"
                    },
                    {
                        "id": "8",
                        "name": "Biscuits",
                        "slug": "biscuits",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/Biscuits.png"
                    },
                    {
                        "id": "41",
                        "name": "Dry Cat Food",
                        "slug": "dry-cat-food",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/DryCatFood.png"
                    },
                    {
                        "id": "25",
                        "name": "Cat Treat",
                        "slug": "cat-treat",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/TreatesCat.png"
                    },
                    {
                        "id": "11",
                        "name": "BOWLS & FEEDERS",
                        "slug": "bowls-feeders",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/Bowls-nd-Feeders.png"
                    },
                    {
                        "id": "34",
                        "name": "DOG ACCESSORIES",
                        "slug": "dog-accessories",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/DogAccessories.png"
                    },
                    {
                        "id": "46",
                        "name": "FESTIVE DRESS",
                        "slug": "festive-dress"
                    },
                    {
                        "id": "70",
                        "name": "PARTY DRESS",
                        "slug": "party-dress"
                    },
                    {
                        "id": "115",
                        "name": "Wet Cat Food",
                        "slug": "wet-cat-food",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/WetCatFood.png"
                    },
                    {
                        "id": "43",
                        "name": "FEED BARREL",
                        "slug": "feed-barrel"
                    },
                    {
                        "id": "116",
                        "name": "Wet Food",
                        "slug": "wet-dog-food",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/Wet-Dog-Food.png"
                    },
                    {
                        "id": "20",
                        "name": "Cat Grooming",
                        "slug": "grooming-cats",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/Grooming.png"
                    },
                    {
                        "id": "57",
                        "name": "GROOMING",
                        "slug": "grooming",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/Grooming-1.png"
                    },
                    {
                        "id": "38",
                        "name": "DOG TOYS",
                        "slug": "dog-toys",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/Dogtoys.png"
                    }
                ],
                "popular_brand_values": [
                    {
                        "id": "388",
                        "name": "ARDEN GRANGE",
                        "slug": "arden-grange",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2023/07/Screenshot-2023-07-15-154901.jpg",
                        "productTermImage": {
                            "id": "68",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Screenshot-2023-07-15-154901.jpg"
                        }
                    },
                    {
                        "id": "445",
                        "name": "Royal Canin",
                        "slug": "royal-canin",
                        "description": "https://pinktest.altisinfonet.in//wp-content/uploads/2020/06/royal-canin.jpg",
                        "productTermImage": {
                            "id": "74",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/royal-canin.jpg"
                        }
                    },
                    {
                        "id": "432",
                        "name": "N&amp;D",
                        "slug": "nd",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2021/11/ND-Logo.png",
                        "productTermImage": {
                            "id": "52",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/ND-Logo.png"
                        }
                    },
                    {
                        "id": "424",
                        "name": "KITTY YUMS",
                        "slug": "kitty-yums",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2023/05/aa-17.jpg",
                        "productTermImage": {
                            "id": "44",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-17.jpg"
                        }
                    },
                    {
                        "id": "431",
                        "name": "N BONE",
                        "slug": "n-bone",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2023/05/aa-16.jpg",
                        "productTermImage": {
                            "id": "51",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-16.jpg"
                        }
                    },
                    {
                        "id": "454",
                        "name": "VET PRO",
                        "slug": "vet-pro",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2023/05/aa-18.jpg",
                        "productTermImage": {
                            "id": "83",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-18.jpg"
                        }
                    },
                    {
                        "id": "387",
                        "name": "APPLAWS",
                        "slug": "applaws",
                        "description": "/wp-content/uploads/2023/05/aa-8.jpg",
                        "productTermImage": {
                            "id": "67",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-8.jpg"
                        }
                    },
                    {
                        "id": "390",
                        "name": "BARK OUT LOUD",
                        "slug": "bark-out-loud",
                        "description": "/wp-content/uploads/2023/05/aa-10.jpg",
                        "productTermImage": {
                            "id": "70",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-10.jpg"
                        }
                    },
                    {
                        "id": "395",
                        "name": "BELLOTTA",
                        "slug": "bellotta",
                        "description": "/wp-content/uploads/2023/05/aa-9.jpg",
                        "productTermImage": {
                            "id": "92",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-9.jpg"
                        }
                    },
                    {
                        "id": "398",
                        "name": "CANINE CREEK",
                        "slug": "canine-creek",
                        "description": "/wp-content/uploads/2023/05/aa-6.jpg",
                        "productTermImage": {
                            "id": "18",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-6.jpg"
                        }
                    },
                    {
                        "id": "406",
                        "name": "DROOLS",
                        "slug": "drools",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2023/05/aa-13.jpg",
                        "productTermImage": {
                            "id": "26",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-13.jpg"
                        }
                    },
                    {
                        "id": "410",
                        "name": "FIRST MEOW",
                        "slug": "first-meow",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2023/05/aa-12.jpg",
                        "productTermImage": {
                            "id": "30",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-12.jpg"
                        }
                    },
                    {
                        "id": "441",
                        "name": "PETSTAR",
                        "slug": "pet-star",
                        "description": "/wp-content/uploads/2023/05/AA-3-300x160.jpg",
                        "productTermImage": {
                            "id": "61",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/AA-3-300x160.jpg"
                        }
                    },
                    {
                        "id": "449",
                        "name": "TASTE OF THE WILD",
                        "slug": "taste-of-the-wild",
                        "description": "/wp-content/uploads/2023/05/AA-1.jpg",
                        "productTermImage": {
                            "id": "78",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/AA-1.jpg"
                        }
                    },
                    {
                        "id": "401",
                        "name": "Cesar",
                        "slug": "cesar",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2020/07/Cesar-Dog-Food-Image-Post.jpg",
                        "productTermImage": {
                            "id": "21",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Cesar-Dog-Food-Image-Post.jpg"
                        }
                    },
                    {
                        "id": "402",
                        "name": "CHIP CHOP",
                        "slug": "chip-chop",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2023/06/aa.jpg",
                        "productTermImage": {
                            "id": "22",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa.jpg"
                        }
                    },
                    {
                        "id": "404",
                        "name": "DOG FEST",
                        "slug": "dog-fest",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2022/08/Capture.jpg",
                        "productTermImage": {
                            "id": "24",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Capture.jpg"
                        }
                    },
                    {
                        "id": "405",
                        "name": "Dogaholic",
                        "slug": "dogaholic",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2021/11/Dogaholic-1.jpg",
                        "productTermImage": {
                            "id": "25",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Dogaholic-1.jpg"
                        }
                    },
                    {
                        "id": "408",
                        "name": "FARMINA",
                        "slug": "farmina",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2021/11/Logo-Farmina-Pet-Foods.jpg",
                        "productTermImage": {
                            "id": "28",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Logo-Farmina-Pet-Foods.jpg"
                        }
                    },
                    {
                        "id": "413",
                        "name": "FRESH FOR PAWS",
                        "slug": "fresh-for-paws",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2022/02/logo-1.png",
                        "productTermImage": {
                            "id": "33",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/logo-1.png"
                        }
                    },
                    {
                        "id": "415",
                        "name": "GNAWLERS",
                        "slug": "gnawlers",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2022/03/GNAWLERS.jpg",
                        "productTermImage": {
                            "id": "35",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/GNAWLERS.jpg"
                        }
                    },
                    {
                        "id": "416",
                        "name": "GOODIES",
                        "slug": "goodies",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2021/12/p8vfwl.jpg",
                        "productTermImage": {
                            "id": "36",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/p8vfwl.jpg"
                        }
                    },
                    {
                        "id": "417",
                        "name": "Himalaya",
                        "slug": "himalaya",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2020/07/himalaya-logo.jpg",
                        "productTermImage": {
                            "id": "37",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/himalaya-logo.jpg"
                        }
                    },
                    {
                        "id": "419",
                        "name": "I Am So",
                        "slug": "i-am-so",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2020/07/WhatsApp-Image-2020-07-24-at-10.58.16-PM.jpeg",
                        "productTermImage": {
                            "id": "39",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/WhatsApp-Image-2020-07-24-at-10.58.16-PM.jpeg"
                        }
                    },
                    {
                        "id": "420",
                        "name": "Jerhigh",
                        "slug": "jerhigh",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2020/08/jer-high-logo-1.png",
                        "productTermImage": {
                            "id": "40",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/jer-high-logo-1.png"
                        }
                    },
                    {
                        "id": "422",
                        "name": "Kittos",
                        "slug": "kittos",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2021/11/KITTOS.jpg",
                        "productTermImage": {
                            "id": "42",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/KITTOS.jpg"
                        }
                    },
                    {
                        "id": "429",
                        "name": "ME-O",
                        "slug": "me-o",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2020/07/plso2i.png",
                        "productTermImage": {
                            "id": "49",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/plso2i.png"
                        }
                    },
                    {
                        "id": "437",
                        "name": "PEDIGREE",
                        "slug": "pedigree",
                        "description": "https://pinktest.altisinfonet.in//wp-content/uploads/2020/06/peddigree-brand.jpg",
                        "productTermImage": {
                            "id": "57",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/peddigree-brand.jpg"
                        }
                    },
                    {
                        "id": "440",
                        "name": "Petstages",
                        "slug": "petstages",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2020/08/t6pqmelfhdxudbv1rpjc.png",
                        "productTermImage": {
                            "id": "60",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/t6pqmelfhdxudbv1rpjc.png"
                        }
                    },
                    {
                        "id": "442",
                        "name": "Pink Paws",
                        "slug": "pink-paws",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2021/11/logo2606.png",
                        "productTermImage": {
                            "id": "62",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/logo2606.png"
                        }
                    },
                    {
                        "id": "443",
                        "name": "Purina",
                        "slug": "purina",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2020/07/purina-logo-2B23F55357-seeklogo.com_.png",
                        "productTermImage": {
                            "id": "63",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/purina-logo-2B23F55357-seeklogo.com_.png"
                        }
                    },
                    {
                        "id": "444",
                        "name": "Rena's recipe",
                        "slug": "renas-recipe",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2020/07/renas-recipe.png",
                        "productTermImage": {
                            "id": "64",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/renas-recipe.png"
                        }
                    },
                    {
                        "id": "446",
                        "name": "SHEBA",
                        "slug": "sheba",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2022/07/61W8TeKpwML._SL1080_-1.jpg",
                        "productTermImage": {
                            "id": "75",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/61W8TeKpwML._SL1080_-1.jpg"
                        }
                    },
                    {
                        "id": "448",
                        "name": "Smart Heart",
                        "slug": "smart-heart",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2020/07/smart-heart.png",
                        "productTermImage": {
                            "id": "77",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/smart-heart.png"
                        }
                    },
                    {
                        "id": "453",
                        "name": "Vet Life",
                        "slug": "vet-life",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2020/07/0d1b8040feeadaf45337ff0e8d30c8ac.png",
                        "productTermImage": {
                            "id": "82",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/0d1b8040feeadaf45337ff0e8d30c8ac.png"
                        }
                    },
                    {
                        "id": "457",
                        "name": "WAGGY ZONE",
                        "slug": "waggy-zone",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2022/01/download-1.jpg",
                        "productTermImage": {
                            "id": "86",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/download-1.jpg"
                        }
                    },
                    {
                        "id": "459",
                        "name": "WANPY",
                        "slug": "wanpy",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2022/11/download.png",
                        "productTermImage": {
                            "id": "88",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/download.png"
                        }
                    },
                    {
                        "id": "460",
                        "name": "Whiskas",
                        "slug": "whiskas",
                        "description": "https://pinktest.altisinfonet.in/wp-content/uploads/2020/07/whiskas-logo-65FC13F562-seeklogo.com_.png",
                        "productTermImage": {
                            "id": "89",
                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/whiskas-logo-65FC13F562-seeklogo.com_.png"
                        }
                    }
                ],
                "our_stories": [
                    {
                        "id": "3",
                        "title": "Priya",
                        "description": "Perfect luxury spa experience destination for your furbaby... huge collection of foods, treats, and all necessary items for your furbaby. The services they provide are commendable.... highly recommended _ <strong>Priya</strong>\\r\\n\\r\\n⭐⭐⭐⭐⭐",
                        "rating": "5",
                        "customer": {
                            "first_name": "",
                            "last_name": ""
                        }
                    },
                    {
                        "id": "1",
                        "title": "Disari Bhakta",
                        "description": "&nbsp;\\r\\n\\r\\n&nbsp;\\r\\n\\r\\n&nbsp;\\r\\n\\r\\nAwesome just awesome❤️❤️❤️❤️❤️❤️❤️❤️.\\r\\n\\r\\nIf you want to pamper your fur baby this is the best place. After getting spa my fur boy is so relaxed &amp; happy. All of the employees are very good &amp; the atmosphere is friendly. Also this place has a variety of collections for pet products. We love most of the products. We decided that we shall go here every month.\\r\\n\\r\\n&nbsp;\\r\\n\\r\\nDefinitely recommend place\\r\\n\\r\\n⭐⭐⭐⭐⭐",
                        "rating": "5",
                        "customer": {
                            "first_name": "abc 2",
                            "last_name": "Da"
                        }
                    }
                ]
            }
        }
    } else {
        return staticFalse();
    }
}

function getStaticHomeBannerResults(): any {
    if (process.env.HOME_STATIC === "true") {
        return {
            "success": true,
            "massage": "Get Home Page Banner Static",
            "data": {
                "home_banners": [
                    {
                        "id": "1",
                        "large_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/04296f2a-43a9-41ec-b381-baa5568f2fdf-.jpg",
                        "medium_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/8d39e208-62fb-45be-b91c-9db36d3debbe-.jpg",
                        "small_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/da198da2-7482-4e62-b59f-f211ca7a37cd-.jpg"
                    },
                    {
                        "id": "2",
                        "large_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/51b92cad-3ec1-4a2d-95dd-61149cce917e-.jpg",
                        "medium_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/cb94e29c-56f7-4f2e-8e6e-25e6a9110eb6-.jpg",
                        "small_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/a8cb4b47-67d3-46f2-bb34-4d017fe6f681-.jpg"
                    },
                    {
                        "id": "3",
                        "large_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/c08ac833-fbf9-49cb-ba50-372c4ba4e198-.jpg",
                        "medium_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/757148f7-616d-4cd0-adf3-161763047bd5-.jpg",
                        "small_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/525cd2d5-639e-4332-83f1-efe97d97962b-.jpg"
                    },
                    {
                        "id": "4",
                        "large_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/4ecb010c-10a2-440b-a1cc-bc8180727f56-.jpg",
                        "medium_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/08561883-d721-4186-aed3-f8052fe953b6-.jpg",
                        "small_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/home_banner/b99c733d-a4a4-417e-8e08-d0710508a555-.jpg"
                    }
                ],
            }
        }
    } else {
        return staticFalse();
    }
}

function getStaticHomeBestSellerBannerResults(): any {
    if (process.env.HOME_STATIC === "true") {
        return {
            "success": true,
            "massage": "Get Home Page Banner",
            "data": {
                "best_seller_banners": [
                    {
                        "id": "4",
                        "large_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/seller_banner/b692eadf-86bd-4fa6-8ac3-4b170b78955d-.jpg",
                        "medium_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/seller_banner/4206c330-7d04-4810-bbc2-8c78dd681aa9-.jpg",
                        "small_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/seller_banner/c1ecf948-1ee5-4479-9b89-e7244ce12303-.jpg"
                    },
                    {
                        "id": "3",
                        "large_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/seller_banner/979a52e7-5ec6-4be1-b6e4-6f170cfeb304-.jpg",
                        "medium_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/seller_banner/c2b35ccb-88e5-4fa5-9479-1540f15a2a83-.jpg",
                        "small_image_device": "https://pinkstore.altisinfonet.in/rest/uploads/seller_banner/f9c4bf3a-c0f2-4fe7-8594-9884edad1856-.jpg"
                    }
                ]
            }
        }
    } else {
        return staticFalse();
    }
}

function getStaticHomeCategoryDataResults(): any {
    if (process.env.HOME_STATIC === "true") {
        return {
            "success": true,
            "massage": "Get Home Page Banner",
            "data": {
                "explore_categories_lists": [
                    {
                        "id": "42",
                        "name": "Dry Food",
                        "slug": "dry-dog-food",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/DryFood.png"
                    },
                    {
                        "id": "8",
                        "name": "Biscuits",
                        "slug": "biscuits",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/Biscuits.png"
                    },
                    {
                        "id": "41",
                        "name": "Dry Cat Food",
                        "slug": "dry-cat-food",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/DryCatFood.png"
                    },
                    {
                        "id": "25",
                        "name": "Cat Treat",
                        "slug": "cat-treat",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/TreatesCat.png"
                    },
                    {
                        "id": "11",
                        "name": "BOWLS & FEEDERS",
                        "slug": "bowls-feeders",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/Bowls-nd-Feeders.png"
                    },
                    {
                        "id": "34",
                        "name": "DOG ACCESSORIES",
                        "slug": "dog-accessories",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/DogAccessories.png"
                    },
                    {
                        "id": "46",
                        "name": "FESTIVE DRESS",
                        "slug": "festive-dress"
                    },
                    {
                        "id": "70",
                        "name": "PARTY DRESS",
                        "slug": "party-dress"
                    },
                    {
                        "id": "115",
                        "name": "Wet Cat Food",
                        "slug": "wet-cat-food",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/WetCatFood.png"
                    },
                    {
                        "id": "43",
                        "name": "FEED BARREL",
                        "slug": "feed-barrel"
                    },
                    {
                        "id": "116",
                        "name": "Wet Food",
                        "slug": "wet-dog-food",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/Wet-Dog-Food.png"
                    },
                    {
                        "id": "20",
                        "name": "Cat Grooming",
                        "slug": "grooming-cats",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/Grooming.png"
                    },
                    {
                        "id": "57",
                        "name": "GROOMING",
                        "slug": "grooming",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/Grooming-1.png"
                    },
                    {
                        "id": "38",
                        "name": "DOG TOYS",
                        "slug": "dog-toys",
                        "image": "https://pinkstore.altisinfonet.in/rest/uploads/Dogtoys.png"
                    }
                ]
            }
        }
    } else {
        return staticFalse();
    }

}

function getMenuStaticResults(): any {
    if (process.env.HOME_STATIC === "true") {
        return {
            "success": true,
            "massage": "Get menus successfully",
            "data": {
                "1": {
                    "id": "1",
                    "name": "Header Menu",
                    "code": 1,
                    "menus": [
                        {
                            "id": "37",
                            "menu_type_id": "1",
                            "menu_item_id": {
                                "id": "1",
                                "title": "Home",
                                "slug": "home"
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "38",
                            "menu_type_id": "1",
                            "menu_item_id": {
                                "id": "39",
                                "name": "DOGS",
                                "sub_categories": [
                                    {
                                        "id": "37",
                                        "name": "DOG FOOD",
                                        "slug": "dog-food-dogs",
                                        "sub_categories": [
                                            {
                                                "id": "42",
                                                "name": "Dry Food",
                                                "slug": "dry-dog-food"
                                            },
                                            {
                                                "id": "64",
                                                "name": "Milk",
                                                "slug": "milk-dog-food-dogs"
                                            },
                                            {
                                                "id": "93",
                                                "name": "Shop All Dog Food",
                                                "slug": "shop-all"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "110",
                                        "name": "TREATS AND BISCUITS",
                                        "slug": "treats-and-biscuits",
                                        "sub_categories": [
                                            {
                                                "id": "8",
                                                "name": "Biscuits",
                                                "slug": "biscuits"
                                            },
                                            {
                                                "id": "97",
                                                "name": "Shop All Treats and Biscuits",
                                                "slug": "shop-all-treats-and-biscuits"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "4",
                                        "name": "BEDDINGS",
                                        "slug": "beddings",
                                        "sub_categories": [
                                            {
                                                "id": "6",
                                                "name": "Beds",
                                                "slug": "beds"
                                            },
                                            {
                                                "id": "75",
                                                "name": "PET CARRY BAG",
                                                "slug": "pet-carry-bag"
                                            },
                                            {
                                                "id": "116",
                                                "name": "Wet Food",
                                                "slug": "wet-dog-food"
                                            },
                                            {
                                                "id": "112",
                                                "name": "Veterinary Diets",
                                                "slug": "veterinary-diets-dog-food-dogs"
                                            },
                                            {
                                                "id": "1",
                                                "name": "ACCESSORIES",
                                                "slug": "accessories"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "11",
                                        "name": "BOWLS & FEEDERS",
                                        "slug": "bowls-feeders",
                                        "sub_categories": [
                                            {
                                                "id": "43",
                                                "name": "FEED BARREL",
                                                "slug": "feed-barrel"
                                            },
                                            {
                                                "id": "35",
                                                "name": "Dog Bowls",
                                                "slug": "dog-bowls"
                                            },
                                            {
                                                "id": "45",
                                                "name": "Feeders",
                                                "slug": "feeders"
                                            },
                                            {
                                                "id": "114",
                                                "name": "WATER BOTTLE",
                                                "slug": "water-bottle"
                                            },
                                            {
                                                "id": "51",
                                                "name": "FOOD DISPENSER",
                                                "slug": "food-dispenser-bowls-feeders"
                                            },
                                            {
                                                "id": "89",
                                                "name": "Shop All Bowls Feeders",
                                                "slug": "shop-all-bowls-feeders"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "15",
                                        "name": "CAGES AND CRATES",
                                        "slug": "cages-and-crates",
                                        "sub_categories": [
                                            {
                                                "id": "14",
                                                "name": "Cages",
                                                "slug": "cages"
                                            },
                                            {
                                                "id": "47",
                                                "name": "Flight Cages",
                                                "slug": "flight-cages"
                                            },
                                            {
                                                "id": "90",
                                                "name": "Shop All Cages and Crates",
                                                "slug": "shop-all-cages-and-crates"
                                            },
                                            {
                                                "id": "63",
                                                "name": "Mat",
                                                "slug": "mat"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "57",
                                        "name": "GROOMING",
                                        "slug": "grooming",
                                        "sub_categories": [
                                            {
                                                "id": "82",
                                                "name": "Shampoo",
                                                "slug": "shampoo-dry-baths"
                                            },
                                            {
                                                "id": "30",
                                                "name": "CONDITIONER",
                                                "slug": "conditioner-dry-baths"
                                            },
                                            {
                                                "id": "40",
                                                "name": "Dry Baths",
                                                "slug": "dry-baths"
                                            },
                                            {
                                                "id": "74",
                                                "name": "PERFUME",
                                                "slug": "perfume"
                                            },
                                            {
                                                "id": "12",
                                                "name": "Brushes & Combs",
                                                "slug": "brushes-combs-grooming"
                                            },
                                            {
                                                "id": "106",
                                                "name": "Towels & Wipes",
                                                "slug": "wipes-grooming"
                                            },
                                            {
                                                "id": "94",
                                                "name": "Shop All Grooming",
                                                "slug": "shop-all-grooming"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "36",
                                        "name": "DOG CLOTHS",
                                        "slug": "dog-cloths",
                                        "sub_categories": [
                                            {
                                                "id": "46",
                                                "name": "FESTIVE DRESS",
                                                "slug": "festive-dress"
                                            },
                                            {
                                                "id": "70",
                                                "name": "PARTY DRESS",
                                                "slug": "party-dress"
                                            },
                                            {
                                                "id": "76",
                                                "name": "RAINCOAT DRESS",
                                                "slug": "raincoat-dress-dog"
                                            },
                                            {
                                                "id": "102",
                                                "name": "SUMMER DRESS",
                                                "slug": "summer-dress-dog"
                                            },
                                            {
                                                "id": "117",
                                                "name": "WINTER DRESS",
                                                "slug": "winter-dress-dog"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "34",
                                        "name": "DOG ACCESSORIES",
                                        "slug": "dog-accessories",
                                        "sub_categories": [
                                            {
                                                "id": "53",
                                                "name": "FOOD SCOOP",
                                                "slug": "food-scoop-dog-accessories"
                                            },
                                            {
                                                "id": "55",
                                                "name": "GLOVE",
                                                "slug": "glove"
                                            },
                                            {
                                                "id": "65",
                                                "name": "MUZZLE",
                                                "slug": "muzzle"
                                            },
                                            {
                                                "id": "67",
                                                "name": "NAIL CLIPPER & SCISSORS",
                                                "slug": "nail-clipper-scissors"
                                            },
                                            {
                                                "id": "3",
                                                "name": "Bandanas",
                                                "slug": "bandanas"
                                            },
                                            {
                                                "id": "9",
                                                "name": "Bow Ties",
                                                "slug": "bow-ties"
                                            },
                                            {
                                                "id": "29",
                                                "name": "Collars, Leashes & Harness",
                                                "slug": "collars-leashes-harness"
                                            },
                                            {
                                                "id": "77",
                                                "name": "RAMPS & TRAVEL",
                                                "slug": "ramps-travel"
                                            },
                                            {
                                                "id": "92",
                                                "name": "Shop All Dog Accessories",
                                                "slug": "shop-all-dog-accessories"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "107",
                                        "name": "TRAINING",
                                        "slug": "training",
                                        "sub_categories": [
                                            {
                                                "id": "108",
                                                "name": "TRAINING ACCESSORIES",
                                                "slug": "accessories-training"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "38",
                                        "name": "DOG TOYS",
                                        "slug": "dog-toys",
                                        "sub_categories": [
                                            {
                                                "id": "28",
                                                "name": "CHEW TOY",
                                                "slug": "chew-toy"
                                            },
                                            {
                                                "id": "100",
                                                "name": "SOFT TOY",
                                                "slug": "soft-toy"
                                            },
                                            {
                                                "id": "59",
                                                "name": "HARD TOY",
                                                "slug": "hard-toy"
                                            },
                                            {
                                                "id": "78",
                                                "name": "ROPE TOY",
                                                "slug": "rope-toy"
                                            },
                                            {
                                                "id": "101",
                                                "name": "SQUEAKY TOY",
                                                "slug": "squeaky-toy"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "60",
                                        "name": "HEALTH",
                                        "slug": "health",
                                        "sub_categories": [
                                            {
                                                "id": "84",
                                                "name": "SHAMPOO & POWDER",
                                                "slug": "shampoo-powder-health"
                                            },
                                            {
                                                "id": "32",
                                                "name": "Dental Care",
                                                "slug": "dental-care-health"
                                            },
                                            {
                                                "id": "103",
                                                "name": "Supplements",
                                                "slug": "supplements"
                                            },
                                            {
                                                "id": "105",
                                                "name": "Ticks & Flea",
                                                "slug": "ticks-flea"
                                            },
                                            {
                                                "id": "71",
                                                "name": "PAW CARE",
                                                "slug": "paw-care"
                                            },
                                            {
                                                "id": "96",
                                                "name": "Shop All Health",
                                                "slug": "shop-all-health"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "62",
                                        "name": "MAINTENANCE",
                                        "slug": "maintenance",
                                        "sub_categories": [
                                            {
                                                "id": "48",
                                                "name": "FLOOR CLEANER",
                                                "slug": "floor-cleaner"
                                            },
                                            {
                                                "id": "27",
                                                "name": "CHEW STOPPER",
                                                "slug": "chew-stopper"
                                            },
                                            {
                                                "id": "33",
                                                "name": "DIAPERS & PADS",
                                                "slug": "diapers-pads-dog"
                                            },
                                            {
                                                "id": "81",
                                                "name": "SCOOP & POOP BAG",
                                                "slug": "scoop-poop-bag-dog"
                                            }
                                        ]
                                    }
                                ],
                                "slug": "dogs"
                            },
                            "menu_item_type": "productCategory"
                        },
                        {
                            "id": "39",
                            "menu_type_id": "1",
                            "menu_item_id": {
                                "id": "26",
                                "name": "CATS",
                                "sub_categories": [
                                    {
                                        "id": "19",
                                        "name": "Cat Food",
                                        "slug": "cat-food-cats",
                                        "sub_categories": [
                                            {
                                                "id": "41",
                                                "name": "Dry Cat Food",
                                                "slug": "dry-cat-food"
                                            },
                                            {
                                                "id": "115",
                                                "name": "Wet Cat Food",
                                                "slug": "wet-cat-food"
                                            },
                                            {
                                                "id": "111",
                                                "name": "VETERINARY DIETS",
                                                "slug": "veterinary-diets"
                                            },
                                            {
                                                "id": "91",
                                                "name": "Shop All Cat Food Cats",
                                                "slug": "shop-all-cat-food-cats"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "109",
                                        "name": "TREATS",
                                        "slug": "treats",
                                        "sub_categories": [
                                            {
                                                "id": "25",
                                                "name": "Cat Treat",
                                                "slug": "cat-treat"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "24",
                                        "name": "Cat Toys",
                                        "slug": "cat-toys",
                                        "sub_categories": [
                                            {
                                                "id": "58",
                                                "name": "HARD TOY",
                                                "slug": "hard-toy-cat-toys"
                                            },
                                            {
                                                "id": "99",
                                                "name": "SOFT TOY",
                                                "slug": "soft-toy-cat-toys"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "20",
                                        "name": "Cat Grooming",
                                        "slug": "grooming-cats",
                                        "sub_categories": [
                                            {
                                                "id": "72",
                                                "name": "PAW CARE",
                                                "slug": "paw-care-grooming-cats"
                                            },
                                            {
                                                "id": "85",
                                                "name": "Shampoos",
                                                "slug": "shampoos"
                                            },
                                            {
                                                "id": "31",
                                                "name": "CONDITIONER",
                                                "slug": "conditioner-dry-baths-grooming-cats"
                                            },
                                            {
                                                "id": "73",
                                                "name": "PERFUME",
                                                "slug": "perfume-grooming-cats"
                                            },
                                            {
                                                "id": "118",
                                                "name": "Wipes",
                                                "slug": "wipes-grooming-cats"
                                            },
                                            {
                                                "id": "13",
                                                "name": "Brushes & Combs",
                                                "slug": "brushes-combs-grooming-cats"
                                            },
                                            {
                                                "id": "95",
                                                "name": "Shop All Grooming Cats",
                                                "slug": "shop-all-grooming-cats"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "22",
                                        "name": "CAT MAINTENANCE",
                                        "slug": "cat-maintenance",
                                        "sub_categories": [
                                            {
                                                "id": "49",
                                                "name": "FLOOR CLEANER",
                                                "slug": "floor-cleaner-cat-maintenance"
                                            },
                                            {
                                                "id": "80",
                                                "name": "SCOOP & POOP BAG",
                                                "slug": "scoop-poop-bag"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "21",
                                        "name": "CAT HEALTH",
                                        "slug": "cat-health",
                                        "sub_categories": [
                                            {
                                                "id": "83",
                                                "name": "SHAMPOO & POWDER",
                                                "slug": "shampoo-powder"
                                            },
                                            {
                                                "id": "104",
                                                "name": "SUPPLEMENTS",
                                                "slug": "supplements-cat-health"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "7",
                                        "name": "Beds & Crates",
                                        "slug": "beds-crates",
                                        "sub_categories": [
                                            {
                                                "id": "17",
                                                "name": "CAT CARRY BAG",
                                                "slug": "cat-carry-bag"
                                            },
                                            {
                                                "id": "23",
                                                "name": "CAT MAT",
                                                "slug": "cat-mat"
                                            },
                                            {
                                                "id": "5",
                                                "name": "BEDS",
                                                "slug": "beds-beds-crates"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "10",
                                        "name": "Bowls",
                                        "slug": "bowls",
                                        "sub_categories": [
                                            {
                                                "id": "113",
                                                "name": "WATER BOTTLE",
                                                "slug": "water-bottle-accessories"
                                            },
                                            {
                                                "id": "16",
                                                "name": "CAT BOWLS",
                                                "slug": "cat-bowls"
                                            },
                                            {
                                                "id": "44",
                                                "name": "FEEDERS",
                                                "slug": "feeders-bowls"
                                            },
                                            {
                                                "id": "50",
                                                "name": "FOOD DISPENSER",
                                                "slug": "food-dispenser"
                                            },
                                            {
                                                "id": "88",
                                                "name": "SHOP ALL BOWLS FEEDERS",
                                                "slug": "shop-all-bowls-feeders-bowls"
                                            }
                                        ]
                                    }
                                ],
                                "slug": "cats"
                            },
                            "menu_item_type": "productCategory"
                        },
                        {
                            "id": "42",
                            "menu_type_id": "1",
                            "menu_item_id": {
                                "id": "98",
                                "name": "SMALL ANIMALS",
                                "sub_categories": [
                                    {
                                        "id": "2",
                                        "name": "ACCESSORIES",
                                        "slug": "accessories-small-animals",
                                        "sub_categories": []
                                    },
                                    {
                                        "id": "54",
                                        "name": "FOODS",
                                        "slug": "foods",
                                        "sub_categories": []
                                    }
                                ],
                                "slug": "small-animals"
                            },
                            "menu_item_type": "productCategory"
                        },
                        {
                            "id": "46",
                            "menu_type_id": "1",
                            "menu_item_id": {
                                "id": "2",
                                "title": "Brand",
                                "slug": "brand",
                                "attributes": {
                                    "id": "1",
                                    "name": "BRAND",
                                    "slug": "brand",
                                    "options": [
                                        {
                                            "id": "388",
                                            "name": "ARDEN GRANGE",
                                            "slug": "arden-grange",
                                            "productTermImage": {
                                                "id": "68",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Screenshot-2023-07-15-154901.jpg"
                                            }
                                        },
                                        {
                                            "id": "445",
                                            "name": "Royal Canin",
                                            "slug": "royal-canin",
                                            "productTermImage": {
                                                "id": "74",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/royal-canin.jpg"
                                            }
                                        },
                                        {
                                            "id": "432",
                                            "name": "N&amp;D",
                                            "slug": "nd",
                                            "productTermImage": {
                                                "id": "52",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/ND-Logo.png"
                                            }
                                        },
                                        {
                                            "id": "424",
                                            "name": "KITTY YUMS",
                                            "slug": "kitty-yums",
                                            "productTermImage": {
                                                "id": "44",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-17.jpg"
                                            }
                                        },
                                        {
                                            "id": "431",
                                            "name": "N BONE",
                                            "slug": "n-bone",
                                            "productTermImage": {
                                                "id": "51",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-16.jpg"
                                            }
                                        },
                                        {
                                            "id": "454",
                                            "name": "VET PRO",
                                            "slug": "vet-pro",
                                            "productTermImage": {
                                                "id": "83",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-18.jpg"
                                            }
                                        },
                                        {
                                            "id": "387",
                                            "name": "APPLAWS",
                                            "slug": "applaws",
                                            "productTermImage": {
                                                "id": "67",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-8.jpg"
                                            }
                                        },
                                        {
                                            "id": "390",
                                            "name": "BARK OUT LOUD",
                                            "slug": "bark-out-loud",
                                            "productTermImage": {
                                                "id": "70",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-10.jpg"
                                            }
                                        },
                                        {
                                            "id": "395",
                                            "name": "BELLOTTA",
                                            "slug": "bellotta",
                                            "productTermImage": {
                                                "id": "92",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-9.jpg"
                                            }
                                        },
                                        {
                                            "id": "398",
                                            "name": "CANINE CREEK",
                                            "slug": "canine-creek",
                                            "productTermImage": {
                                                "id": "18",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-6.jpg"
                                            }
                                        },
                                        {
                                            "id": "406",
                                            "name": "DROOLS",
                                            "slug": "drools",
                                            "productTermImage": {
                                                "id": "26",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-13.jpg"
                                            }
                                        },
                                        {
                                            "id": "410",
                                            "name": "FIRST MEOW",
                                            "slug": "first-meow",
                                            "productTermImage": {
                                                "id": "30",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-12.jpg"
                                            }
                                        },
                                        {
                                            "id": "441",
                                            "name": "PETSTAR",
                                            "slug": "pet-star",
                                            "productTermImage": {
                                                "id": "61",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/AA-3-300x160.jpg"
                                            }
                                        },
                                        {
                                            "id": "449",
                                            "name": "TASTE OF THE WILD",
                                            "slug": "taste-of-the-wild",
                                            "productTermImage": {
                                                "id": "78",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/AA-1.jpg"
                                            }
                                        },
                                        {
                                            "id": "401",
                                            "name": "Cesar",
                                            "slug": "cesar",
                                            "productTermImage": {
                                                "id": "21",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Cesar-Dog-Food-Image-Post.jpg"
                                            }
                                        },
                                        {
                                            "id": "402",
                                            "name": "CHIP CHOP",
                                            "slug": "chip-chop",
                                            "productTermImage": {
                                                "id": "22",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa.jpg"
                                            }
                                        },
                                        {
                                            "id": "404",
                                            "name": "DOG FEST",
                                            "slug": "dog-fest",
                                            "productTermImage": {
                                                "id": "24",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Capture.jpg"
                                            }
                                        },
                                        {
                                            "id": "405",
                                            "name": "Dogaholic",
                                            "slug": "dogaholic",
                                            "productTermImage": {
                                                "id": "25",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Dogaholic-1.jpg"
                                            }
                                        },
                                        {
                                            "id": "408",
                                            "name": "FARMINA",
                                            "slug": "farmina",
                                            "productTermImage": {
                                                "id": "28",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Logo-Farmina-Pet-Foods.jpg"
                                            }
                                        },
                                        {
                                            "id": "413",
                                            "name": "FRESH FOR PAWS",
                                            "slug": "fresh-for-paws",
                                            "productTermImage": {
                                                "id": "33",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/logo-1.png"
                                            }
                                        },
                                        {
                                            "id": "415",
                                            "name": "GNAWLERS",
                                            "slug": "gnawlers",
                                            "productTermImage": {
                                                "id": "35",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/GNAWLERS.jpg"
                                            }
                                        },
                                        {
                                            "id": "416",
                                            "name": "GOODIES",
                                            "slug": "goodies",
                                            "productTermImage": {
                                                "id": "36",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/p8vfwl.jpg"
                                            }
                                        },
                                        {
                                            "id": "417",
                                            "name": "Himalaya",
                                            "slug": "himalaya",
                                            "productTermImage": {
                                                "id": "37",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/himalaya-logo.jpg"
                                            }
                                        },
                                        {
                                            "id": "419",
                                            "name": "I Am So",
                                            "slug": "i-am-so",
                                            "productTermImage": {
                                                "id": "39",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/WhatsApp-Image-2020-07-24-at-10.58.16-PM.jpeg"
                                            }
                                        },
                                        {
                                            "id": "420",
                                            "name": "Jerhigh",
                                            "slug": "jerhigh",
                                            "productTermImage": {
                                                "id": "40",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/jer-high-logo-1.png"
                                            }
                                        },
                                        {
                                            "id": "422",
                                            "name": "Kittos",
                                            "slug": "kittos",
                                            "productTermImage": {
                                                "id": "42",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/KITTOS.jpg"
                                            }
                                        },
                                        {
                                            "id": "429",
                                            "name": "ME-O",
                                            "slug": "me-o",
                                            "productTermImage": {
                                                "id": "49",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/plso2i.png"
                                            }
                                        },
                                        {
                                            "id": "437",
                                            "name": "PEDIGREE",
                                            "slug": "pedigree",
                                            "productTermImage": {
                                                "id": "57",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/peddigree-brand.jpg"
                                            }
                                        },
                                        {
                                            "id": "440",
                                            "name": "Petstages",
                                            "slug": "petstages",
                                            "productTermImage": {
                                                "id": "60",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/t6pqmelfhdxudbv1rpjc.png"
                                            }
                                        },
                                        {
                                            "id": "442",
                                            "name": "Pink Paws",
                                            "slug": "pink-paws",
                                            "productTermImage": {
                                                "id": "62",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/logo2606.png"
                                            }
                                        },
                                        {
                                            "id": "443",
                                            "name": "Purina",
                                            "slug": "purina",
                                            "productTermImage": {
                                                "id": "63",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/purina-logo-2B23F55357-seeklogo.com_.png"
                                            }
                                        },
                                        {
                                            "id": "444",
                                            "name": "Rena's recipe",
                                            "slug": "renas-recipe",
                                            "productTermImage": {
                                                "id": "64",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/renas-recipe.png"
                                            }
                                        },
                                        {
                                            "id": "446",
                                            "name": "SHEBA",
                                            "slug": "sheba",
                                            "productTermImage": {
                                                "id": "75",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/61W8TeKpwML._SL1080_-1.jpg"
                                            }
                                        },
                                        {
                                            "id": "448",
                                            "name": "Smart Heart",
                                            "slug": "smart-heart",
                                            "productTermImage": {
                                                "id": "77",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/smart-heart.png"
                                            }
                                        },
                                        {
                                            "id": "453",
                                            "name": "Vet Life",
                                            "slug": "vet-life",
                                            "productTermImage": {
                                                "id": "82",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/0d1b8040feeadaf45337ff0e8d30c8ac.png"
                                            }
                                        },
                                        {
                                            "id": "457",
                                            "name": "WAGGY ZONE",
                                            "slug": "waggy-zone",
                                            "productTermImage": {
                                                "id": "86",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/download-1.jpg"
                                            }
                                        },
                                        {
                                            "id": "459",
                                            "name": "WANPY",
                                            "slug": "wanpy",
                                            "productTermImage": {
                                                "id": "88",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/download.png"
                                            }
                                        },
                                        {
                                            "id": "460",
                                            "name": "Whiskas",
                                            "slug": "whiskas",
                                            "productTermImage": {
                                                "id": "89",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/whiskas-logo-65FC13F562-seeklogo.com_.png"
                                            }
                                        }
                                    ]
                                }
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "47",
                            "menu_type_id": "1",
                            "menu_item_id": {
                                "id": "13",
                                "name": "SHOP BY BREED",
                                "link": "custom://atr/breed",
                                "options": [
                                    {
                                        "id": "462",
                                        "name": "Beagle",
                                        "slug": "beagles",
                                        "productTermImage": {
                                            "id": "94",
                                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/beagle.png"
                                        }
                                    },
                                    {
                                        "id": "463",
                                        "name": "Boxers",
                                        "slug": "boxers",
                                        "productTermImage": {
                                            "id": "95",
                                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Boxer-.png"
                                        }
                                    },
                                    {
                                        "id": "464",
                                        "name": "COCKER",
                                        "slug": "cocker",
                                        "productTermImage": {
                                            "id": "96",
                                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Cocker.png"
                                        }
                                    },
                                    {
                                        "id": "465",
                                        "name": "Dachshund",
                                        "slug": "dachshund",
                                        "productTermImage": {
                                            "id": "97",
                                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/DachshundImage.png"
                                        }
                                    },
                                    {
                                        "id": "466",
                                        "name": "Doberman",
                                        "slug": "doberman-2",
                                        "productTermImage": {
                                            "id": "98",
                                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/DobermanImage-1.png"
                                        }
                                    },
                                    {
                                        "id": "467",
                                        "name": "German Shepherd",
                                        "slug": "german-shepherd",
                                        "productTermImage": {
                                            "id": "99",
                                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/GERMAN-SHAPHARD.png"
                                        }
                                    },
                                    {
                                        "id": "468",
                                        "name": "GIANT",
                                        "slug": "giant",
                                        "productTermImage": {
                                            "id": "100",
                                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Giant-Breed.png"
                                        }
                                    },
                                    {
                                        "id": "469",
                                        "name": "Golden Retrievers",
                                        "slug": "golden-retrievers",
                                        "productTermImage": {
                                            "id": "101",
                                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Golden-Retriver.png"
                                        }
                                    },
                                    {
                                        "id": "470",
                                        "name": "Huskies",
                                        "slug": "huskie",
                                        "productTermImage": {
                                            "id": "102",
                                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Husky.png"
                                        }
                                    },
                                    {
                                        "id": "471",
                                        "name": "Indies",
                                        "slug": "indies",
                                        "productTermImage": {
                                            "id": "103",
                                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Indies.png"
                                        }
                                    },
                                    {
                                        "id": "472",
                                        "name": "Labrador",
                                        "slug": "labradors",
                                        "productTermImage": {
                                            "id": "104",
                                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/labrador.png"
                                        }
                                    },
                                    {
                                        "id": "473",
                                        "name": "Lhasa Apso",
                                        "slug": "lhasa-apso-2",
                                        "productTermImage": {
                                            "id": "105",
                                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Lhasa-ApsoImage.png"
                                        }
                                    },
                                    {
                                        "id": "474",
                                        "name": "Pomeranian",
                                        "slug": "pomeranian",
                                        "productTermImage": {
                                            "id": "106",
                                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Pomeranianimg.png"
                                        }
                                    },
                                    {
                                        "id": "475",
                                        "name": "Pugs",
                                        "slug": "pug",
                                        "productTermImage": {
                                            "id": "107",
                                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/pugs.png"
                                        }
                                    },
                                    {
                                        "id": "476",
                                        "name": "Rottweiler",
                                        "slug": "rottweiler",
                                        "productTermImage": {
                                            "id": "108",
                                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Rotweiller.png"
                                        }
                                    },
                                    {
                                        "id": "477",
                                        "name": "Shih Tzu",
                                        "slug": "shih-tzu",
                                        "productTermImage": {
                                            "id": "109",
                                            "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/shi-tezu.png"
                                        }
                                    }
                                ]
                            },
                            "menu_item_type": "customMenu"
                        },
                        {
                            "id": "48",
                            "menu_type_id": "1",
                            "menu_item_id": {
                                "id": "3",
                                "title": "Best Selling",
                                "slug": "best-selling",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "49",
                            "menu_type_id": "1",
                            "menu_item_id": {
                                "id": "4",
                                "title": "New arrivals",
                                "slug": "new-arrivals",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "50",
                            "menu_type_id": "1",
                            "menu_item_id": {
                                "id": "5",
                                "title": "Offer",
                                "slug": "offer",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "51",
                            "menu_type_id": "1",
                            "menu_item_id": {
                                "id": "6",
                                "title": "Stores Locator",
                                "slug": "stores-locator",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "52",
                            "menu_type_id": "1",
                            "menu_item_id": {
                                "id": "7",
                                "title": "Contact us",
                                "slug": "contact-us",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "53",
                            "menu_type_id": "1",
                            "menu_item_id": {
                                "id": "14",
                                "name": "Blog",
                                "link": "/blog"
                            },
                            "menu_item_type": "customMenu"
                        }
                    ]
                },
                "2": {
                    "id": "8",
                    "name": "Online Shopping",
                    "code": 2,
                    "menus": [
                        {
                            "id": "55",
                            "menu_type_id": "8",
                            "menu_item_id": {
                                "id": "39",
                                "name": "DOGS",
                                "sub_categories": [
                                    {
                                        "id": "37",
                                        "name": "DOG FOOD",
                                        "slug": "dog-food-dogs",
                                        "sub_categories": [
                                            {
                                                "id": "42",
                                                "name": "Dry Food",
                                                "slug": "dry-dog-food"
                                            },
                                            {
                                                "id": "64",
                                                "name": "Milk",
                                                "slug": "milk-dog-food-dogs"
                                            },
                                            {
                                                "id": "93",
                                                "name": "Shop All Dog Food",
                                                "slug": "shop-all"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "110",
                                        "name": "TREATS AND BISCUITS",
                                        "slug": "treats-and-biscuits",
                                        "sub_categories": [
                                            {
                                                "id": "8",
                                                "name": "Biscuits",
                                                "slug": "biscuits"
                                            },
                                            {
                                                "id": "97",
                                                "name": "Shop All Treats and Biscuits",
                                                "slug": "shop-all-treats-and-biscuits"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "4",
                                        "name": "BEDDINGS",
                                        "slug": "beddings",
                                        "sub_categories": [
                                            {
                                                "id": "6",
                                                "name": "Beds",
                                                "slug": "beds"
                                            },
                                            {
                                                "id": "75",
                                                "name": "PET CARRY BAG",
                                                "slug": "pet-carry-bag"
                                            },
                                            {
                                                "id": "116",
                                                "name": "Wet Food",
                                                "slug": "wet-dog-food"
                                            },
                                            {
                                                "id": "112",
                                                "name": "Veterinary Diets",
                                                "slug": "veterinary-diets-dog-food-dogs"
                                            },
                                            {
                                                "id": "1",
                                                "name": "ACCESSORIES",
                                                "slug": "accessories"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "11",
                                        "name": "BOWLS & FEEDERS",
                                        "slug": "bowls-feeders",
                                        "sub_categories": [
                                            {
                                                "id": "43",
                                                "name": "FEED BARREL",
                                                "slug": "feed-barrel"
                                            },
                                            {
                                                "id": "35",
                                                "name": "Dog Bowls",
                                                "slug": "dog-bowls"
                                            },
                                            {
                                                "id": "45",
                                                "name": "Feeders",
                                                "slug": "feeders"
                                            },
                                            {
                                                "id": "114",
                                                "name": "WATER BOTTLE",
                                                "slug": "water-bottle"
                                            },
                                            {
                                                "id": "51",
                                                "name": "FOOD DISPENSER",
                                                "slug": "food-dispenser-bowls-feeders"
                                            },
                                            {
                                                "id": "89",
                                                "name": "Shop All Bowls Feeders",
                                                "slug": "shop-all-bowls-feeders"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "15",
                                        "name": "CAGES AND CRATES",
                                        "slug": "cages-and-crates",
                                        "sub_categories": [
                                            {
                                                "id": "14",
                                                "name": "Cages",
                                                "slug": "cages"
                                            },
                                            {
                                                "id": "47",
                                                "name": "Flight Cages",
                                                "slug": "flight-cages"
                                            },
                                            {
                                                "id": "90",
                                                "name": "Shop All Cages and Crates",
                                                "slug": "shop-all-cages-and-crates"
                                            },
                                            {
                                                "id": "63",
                                                "name": "Mat",
                                                "slug": "mat"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "57",
                                        "name": "GROOMING",
                                        "slug": "grooming",
                                        "sub_categories": [
                                            {
                                                "id": "82",
                                                "name": "Shampoo",
                                                "slug": "shampoo-dry-baths"
                                            },
                                            {
                                                "id": "30",
                                                "name": "CONDITIONER",
                                                "slug": "conditioner-dry-baths"
                                            },
                                            {
                                                "id": "40",
                                                "name": "Dry Baths",
                                                "slug": "dry-baths"
                                            },
                                            {
                                                "id": "74",
                                                "name": "PERFUME",
                                                "slug": "perfume"
                                            },
                                            {
                                                "id": "12",
                                                "name": "Brushes & Combs",
                                                "slug": "brushes-combs-grooming"
                                            },
                                            {
                                                "id": "106",
                                                "name": "Towels & Wipes",
                                                "slug": "wipes-grooming"
                                            },
                                            {
                                                "id": "94",
                                                "name": "Shop All Grooming",
                                                "slug": "shop-all-grooming"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "36",
                                        "name": "DOG CLOTHS",
                                        "slug": "dog-cloths",
                                        "sub_categories": [
                                            {
                                                "id": "46",
                                                "name": "FESTIVE DRESS",
                                                "slug": "festive-dress"
                                            },
                                            {
                                                "id": "70",
                                                "name": "PARTY DRESS",
                                                "slug": "party-dress"
                                            },
                                            {
                                                "id": "76",
                                                "name": "RAINCOAT DRESS",
                                                "slug": "raincoat-dress-dog"
                                            },
                                            {
                                                "id": "102",
                                                "name": "SUMMER DRESS",
                                                "slug": "summer-dress-dog"
                                            },
                                            {
                                                "id": "117",
                                                "name": "WINTER DRESS",
                                                "slug": "winter-dress-dog"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "34",
                                        "name": "DOG ACCESSORIES",
                                        "slug": "dog-accessories",
                                        "sub_categories": [
                                            {
                                                "id": "53",
                                                "name": "FOOD SCOOP",
                                                "slug": "food-scoop-dog-accessories"
                                            },
                                            {
                                                "id": "55",
                                                "name": "GLOVE",
                                                "slug": "glove"
                                            },
                                            {
                                                "id": "65",
                                                "name": "MUZZLE",
                                                "slug": "muzzle"
                                            },
                                            {
                                                "id": "67",
                                                "name": "NAIL CLIPPER & SCISSORS",
                                                "slug": "nail-clipper-scissors"
                                            },
                                            {
                                                "id": "3",
                                                "name": "Bandanas",
                                                "slug": "bandanas"
                                            },
                                            {
                                                "id": "9",
                                                "name": "Bow Ties",
                                                "slug": "bow-ties"
                                            },
                                            {
                                                "id": "29",
                                                "name": "Collars, Leashes & Harness",
                                                "slug": "collars-leashes-harness"
                                            },
                                            {
                                                "id": "77",
                                                "name": "RAMPS & TRAVEL",
                                                "slug": "ramps-travel"
                                            },
                                            {
                                                "id": "92",
                                                "name": "Shop All Dog Accessories",
                                                "slug": "shop-all-dog-accessories"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "107",
                                        "name": "TRAINING",
                                        "slug": "training",
                                        "sub_categories": [
                                            {
                                                "id": "108",
                                                "name": "TRAINING ACCESSORIES",
                                                "slug": "accessories-training"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "38",
                                        "name": "DOG TOYS",
                                        "slug": "dog-toys",
                                        "sub_categories": [
                                            {
                                                "id": "28",
                                                "name": "CHEW TOY",
                                                "slug": "chew-toy"
                                            },
                                            {
                                                "id": "100",
                                                "name": "SOFT TOY",
                                                "slug": "soft-toy"
                                            },
                                            {
                                                "id": "59",
                                                "name": "HARD TOY",
                                                "slug": "hard-toy"
                                            },
                                            {
                                                "id": "78",
                                                "name": "ROPE TOY",
                                                "slug": "rope-toy"
                                            },
                                            {
                                                "id": "101",
                                                "name": "SQUEAKY TOY",
                                                "slug": "squeaky-toy"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "60",
                                        "name": "HEALTH",
                                        "slug": "health",
                                        "sub_categories": [
                                            {
                                                "id": "84",
                                                "name": "SHAMPOO & POWDER",
                                                "slug": "shampoo-powder-health"
                                            },
                                            {
                                                "id": "32",
                                                "name": "Dental Care",
                                                "slug": "dental-care-health"
                                            },
                                            {
                                                "id": "103",
                                                "name": "Supplements",
                                                "slug": "supplements"
                                            },
                                            {
                                                "id": "105",
                                                "name": "Ticks & Flea",
                                                "slug": "ticks-flea"
                                            },
                                            {
                                                "id": "71",
                                                "name": "PAW CARE",
                                                "slug": "paw-care"
                                            },
                                            {
                                                "id": "96",
                                                "name": "Shop All Health",
                                                "slug": "shop-all-health"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "62",
                                        "name": "MAINTENANCE",
                                        "slug": "maintenance",
                                        "sub_categories": [
                                            {
                                                "id": "48",
                                                "name": "FLOOR CLEANER",
                                                "slug": "floor-cleaner"
                                            },
                                            {
                                                "id": "27",
                                                "name": "CHEW STOPPER",
                                                "slug": "chew-stopper"
                                            },
                                            {
                                                "id": "33",
                                                "name": "DIAPERS & PADS",
                                                "slug": "diapers-pads-dog"
                                            },
                                            {
                                                "id": "81",
                                                "name": "SCOOP & POOP BAG",
                                                "slug": "scoop-poop-bag-dog"
                                            }
                                        ]
                                    }
                                ],
                                "slug": "dogs"
                            },
                            "menu_item_type": "productCategory"
                        },
                        {
                            "id": "56",
                            "menu_type_id": "8",
                            "menu_item_id": {
                                "id": "26",
                                "name": "CATS",
                                "sub_categories": [
                                    {
                                        "id": "19",
                                        "name": "Cat Food",
                                        "slug": "cat-food-cats",
                                        "sub_categories": [
                                            {
                                                "id": "41",
                                                "name": "Dry Cat Food",
                                                "slug": "dry-cat-food"
                                            },
                                            {
                                                "id": "115",
                                                "name": "Wet Cat Food",
                                                "slug": "wet-cat-food"
                                            },
                                            {
                                                "id": "111",
                                                "name": "VETERINARY DIETS",
                                                "slug": "veterinary-diets"
                                            },
                                            {
                                                "id": "91",
                                                "name": "Shop All Cat Food Cats",
                                                "slug": "shop-all-cat-food-cats"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "109",
                                        "name": "TREATS",
                                        "slug": "treats",
                                        "sub_categories": [
                                            {
                                                "id": "25",
                                                "name": "Cat Treat",
                                                "slug": "cat-treat"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "24",
                                        "name": "Cat Toys",
                                        "slug": "cat-toys",
                                        "sub_categories": [
                                            {
                                                "id": "58",
                                                "name": "HARD TOY",
                                                "slug": "hard-toy-cat-toys"
                                            },
                                            {
                                                "id": "99",
                                                "name": "SOFT TOY",
                                                "slug": "soft-toy-cat-toys"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "20",
                                        "name": "Cat Grooming",
                                        "slug": "grooming-cats",
                                        "sub_categories": [
                                            {
                                                "id": "72",
                                                "name": "PAW CARE",
                                                "slug": "paw-care-grooming-cats"
                                            },
                                            {
                                                "id": "85",
                                                "name": "Shampoos",
                                                "slug": "shampoos"
                                            },
                                            {
                                                "id": "31",
                                                "name": "CONDITIONER",
                                                "slug": "conditioner-dry-baths-grooming-cats"
                                            },
                                            {
                                                "id": "73",
                                                "name": "PERFUME",
                                                "slug": "perfume-grooming-cats"
                                            },
                                            {
                                                "id": "118",
                                                "name": "Wipes",
                                                "slug": "wipes-grooming-cats"
                                            },
                                            {
                                                "id": "13",
                                                "name": "Brushes & Combs",
                                                "slug": "brushes-combs-grooming-cats"
                                            },
                                            {
                                                "id": "95",
                                                "name": "Shop All Grooming Cats",
                                                "slug": "shop-all-grooming-cats"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "22",
                                        "name": "CAT MAINTENANCE",
                                        "slug": "cat-maintenance",
                                        "sub_categories": [
                                            {
                                                "id": "49",
                                                "name": "FLOOR CLEANER",
                                                "slug": "floor-cleaner-cat-maintenance"
                                            },
                                            {
                                                "id": "80",
                                                "name": "SCOOP & POOP BAG",
                                                "slug": "scoop-poop-bag"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "21",
                                        "name": "CAT HEALTH",
                                        "slug": "cat-health",
                                        "sub_categories": [
                                            {
                                                "id": "83",
                                                "name": "SHAMPOO & POWDER",
                                                "slug": "shampoo-powder"
                                            },
                                            {
                                                "id": "104",
                                                "name": "SUPPLEMENTS",
                                                "slug": "supplements-cat-health"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "7",
                                        "name": "Beds & Crates",
                                        "slug": "beds-crates",
                                        "sub_categories": [
                                            {
                                                "id": "17",
                                                "name": "CAT CARRY BAG",
                                                "slug": "cat-carry-bag"
                                            },
                                            {
                                                "id": "23",
                                                "name": "CAT MAT",
                                                "slug": "cat-mat"
                                            },
                                            {
                                                "id": "5",
                                                "name": "BEDS",
                                                "slug": "beds-beds-crates"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "10",
                                        "name": "Bowls",
                                        "slug": "bowls",
                                        "sub_categories": [
                                            {
                                                "id": "113",
                                                "name": "WATER BOTTLE",
                                                "slug": "water-bottle-accessories"
                                            },
                                            {
                                                "id": "16",
                                                "name": "CAT BOWLS",
                                                "slug": "cat-bowls"
                                            },
                                            {
                                                "id": "44",
                                                "name": "FEEDERS",
                                                "slug": "feeders-bowls"
                                            },
                                            {
                                                "id": "50",
                                                "name": "FOOD DISPENSER",
                                                "slug": "food-dispenser"
                                            },
                                            {
                                                "id": "88",
                                                "name": "SHOP ALL BOWLS FEEDERS",
                                                "slug": "shop-all-bowls-feeders-bowls"
                                            }
                                        ]
                                    }
                                ],
                                "slug": "cats"
                            },
                            "menu_item_type": "productCategory"
                        },
                        {
                            "id": "57",
                            "menu_type_id": "8",
                            "menu_item_id": {
                                "id": "1",
                                "name": "ACCESSORIES",
                                "sub_categories": [
                                    {
                                        "id": "52",
                                        "name": "FOOD SCOOP",
                                        "slug": "food-scoop",
                                        "sub_categories": []
                                    },
                                    {
                                        "id": "56",
                                        "name": "GLOVE",
                                        "slug": "glove-accessories",
                                        "sub_categories": []
                                    },
                                    {
                                        "id": "18",
                                        "name": "Cat Collars & Bows",
                                        "slug": "cat-collars-bows",
                                        "sub_categories": []
                                    },
                                    {
                                        "id": "61",
                                        "name": "Litter Accessories",
                                        "slug": "litter-accessories",
                                        "sub_categories": []
                                    },
                                    {
                                        "id": "66",
                                        "name": "NAIL CLIPPER",
                                        "slug": "nail-clipper-accessories",
                                        "sub_categories": [
                                            {
                                                "id": "79",
                                                "name": "s",
                                                "slug": "service-one"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "87",
                                        "name": "Shop All Accessories",
                                        "slug": "shop-all-accessories",
                                        "sub_categories": []
                                    }
                                ],
                                "slug": "accessories"
                            },
                            "menu_item_type": "productCategory"
                        },
                        {
                            "id": "58",
                            "menu_type_id": "8",
                            "menu_item_id": {
                                "id": "54",
                                "name": "FOODS",
                                "sub_categories": [],
                                "slug": "foods"
                            },
                            "menu_item_type": "productCategory"
                        },
                        {
                            "id": "59",
                            "menu_type_id": "8",
                            "menu_item_id": {
                                "id": "8",
                                "name": "Biscuits",
                                "sub_categories": [],
                                "slug": "biscuits"
                            },
                            "menu_item_type": "productCategory"
                        },
                        {
                            "id": "60",
                            "menu_type_id": "8",
                            "menu_item_id": {
                                "id": "6",
                                "title": "Stores Locator",
                                "slug": "stores-locator",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "61",
                            "menu_type_id": "8",
                            "menu_item_id": {
                                "id": "8",
                                "title": "RottweIler",
                                "slug": "rottweiler",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "62",
                            "menu_type_id": "8",
                            "menu_item_id": {
                                "id": "9",
                                "title": "Giant",
                                "slug": "giant",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "65",
                            "menu_type_id": "8",
                            "menu_item_id": {
                                "id": "10",
                                "title": "Cocker",
                                "slug": "cocker",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "66",
                            "menu_type_id": "8",
                            "menu_item_id": {
                                "id": "17",
                                "name": "Blog",
                                "link": "/blog"
                            },
                            "menu_item_type": "customMenu"
                        },
                        {
                            "id": "67",
                            "menu_type_id": "8",
                            "menu_item_id": {
                                "id": "11",
                                "title": "Lhasa Apso",
                                "slug": "lhasa-apso",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "68",
                            "menu_type_id": "8",
                            "menu_item_id": {
                                "id": "12",
                                "title": "Pomeranian",
                                "slug": "pomeranian",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "69",
                            "menu_type_id": "8",
                            "menu_item_id": {
                                "id": "13",
                                "title": "Doberman",
                                "slug": "doberman",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "70",
                            "menu_type_id": "8",
                            "menu_item_id": {
                                "id": "14",
                                "title": "Dachshund",
                                "slug": "dachshund",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        }
                    ]
                },
                "3": {
                    "id": "9",
                    "name": "Quick Links",
                    "code": 3,
                    "menus": [
                        {
                            "id": "71",
                            "menu_type_id": "9",
                            "menu_item_id": {
                                "id": "18",
                                "name": "Contact Us",
                                "link": "/contact-us"
                            },
                            "menu_item_type": "customMenu"
                        },
                        {
                            "id": "72",
                            "menu_type_id": "9",
                            "menu_item_id": {
                                "id": "15",
                                "title": "Privacy Policy",
                                "slug": "privacy-policy",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "73",
                            "menu_type_id": "9",
                            "menu_item_id": {
                                "id": "16",
                                "title": "Terms Of Use",
                                "slug": "terms-of-use",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "74",
                            "menu_type_id": "9",
                            "menu_item_id": {
                                "id": "17",
                                "title": "Shipping Policy",
                                "slug": "shipping-policy",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "75",
                            "menu_type_id": "9",
                            "menu_item_id": {
                                "id": "18",
                                "title": "Cancellations & Refunds",
                                "slug": "cancellations-and-refunds",
                                "attributes": null
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "76",
                            "menu_type_id": "9",
                            "menu_item_id": {
                                "id": "19",
                                "name": "Stores",
                                "link": "/stores-locator"
                            },
                            "menu_item_type": "customMenu"
                        }
                    ]
                },
                "4": {
                    "id": "10",
                    "name": "Explore",
                    "code": 4,
                    "menus": [
                        {
                            "id": "77",
                            "menu_type_id": "10",
                            "menu_item_id": {
                                "id": "1",
                                "title": "Home",
                                "slug": "home"
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "78",
                            "menu_type_id": "10",
                            "menu_item_id": {
                                "id": "2",
                                "title": "Brand",
                                "slug": "brand",
                                "attributes": {
                                    "id": "1",
                                    "name": "BRAND",
                                    "slug": "brand",
                                    "options": [
                                        {
                                            "id": "388",
                                            "name": "ARDEN GRANGE",
                                            "slug": "arden-grange",
                                            "productTermImage": {
                                                "id": "68",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Screenshot-2023-07-15-154901.jpg"
                                            }
                                        },
                                        {
                                            "id": "445",
                                            "name": "Royal Canin",
                                            "slug": "royal-canin",
                                            "productTermImage": {
                                                "id": "74",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/royal-canin.jpg"
                                            }
                                        },
                                        {
                                            "id": "432",
                                            "name": "N&amp;D",
                                            "slug": "nd",
                                            "productTermImage": {
                                                "id": "52",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/ND-Logo.png"
                                            }
                                        },
                                        {
                                            "id": "424",
                                            "name": "KITTY YUMS",
                                            "slug": "kitty-yums",
                                            "productTermImage": {
                                                "id": "44",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-17.jpg"
                                            }
                                        },
                                        {
                                            "id": "431",
                                            "name": "N BONE",
                                            "slug": "n-bone",
                                            "productTermImage": {
                                                "id": "51",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-16.jpg"
                                            }
                                        },
                                        {
                                            "id": "454",
                                            "name": "VET PRO",
                                            "slug": "vet-pro",
                                            "productTermImage": {
                                                "id": "83",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-18.jpg"
                                            }
                                        },
                                        {
                                            "id": "387",
                                            "name": "APPLAWS",
                                            "slug": "applaws",
                                            "productTermImage": {
                                                "id": "67",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-8.jpg"
                                            }
                                        },
                                        {
                                            "id": "390",
                                            "name": "BARK OUT LOUD",
                                            "slug": "bark-out-loud",
                                            "productTermImage": {
                                                "id": "70",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-10.jpg"
                                            }
                                        },
                                        {
                                            "id": "395",
                                            "name": "BELLOTTA",
                                            "slug": "bellotta",
                                            "productTermImage": {
                                                "id": "92",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-9.jpg"
                                            }
                                        },
                                        {
                                            "id": "398",
                                            "name": "CANINE CREEK",
                                            "slug": "canine-creek",
                                            "productTermImage": {
                                                "id": "18",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-6.jpg"
                                            }
                                        },
                                        {
                                            "id": "406",
                                            "name": "DROOLS",
                                            "slug": "drools",
                                            "productTermImage": {
                                                "id": "26",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-13.jpg"
                                            }
                                        },
                                        {
                                            "id": "410",
                                            "name": "FIRST MEOW",
                                            "slug": "first-meow",
                                            "productTermImage": {
                                                "id": "30",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa-12.jpg"
                                            }
                                        },
                                        {
                                            "id": "441",
                                            "name": "PETSTAR",
                                            "slug": "pet-star",
                                            "productTermImage": {
                                                "id": "61",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/AA-3-300x160.jpg"
                                            }
                                        },
                                        {
                                            "id": "449",
                                            "name": "TASTE OF THE WILD",
                                            "slug": "taste-of-the-wild",
                                            "productTermImage": {
                                                "id": "78",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/AA-1.jpg"
                                            }
                                        },
                                        {
                                            "id": "401",
                                            "name": "Cesar",
                                            "slug": "cesar",
                                            "productTermImage": {
                                                "id": "21",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Cesar-Dog-Food-Image-Post.jpg"
                                            }
                                        },
                                        {
                                            "id": "402",
                                            "name": "CHIP CHOP",
                                            "slug": "chip-chop",
                                            "productTermImage": {
                                                "id": "22",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/aa.jpg"
                                            }
                                        },
                                        {
                                            "id": "404",
                                            "name": "DOG FEST",
                                            "slug": "dog-fest",
                                            "productTermImage": {
                                                "id": "24",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Capture.jpg"
                                            }
                                        },
                                        {
                                            "id": "405",
                                            "name": "Dogaholic",
                                            "slug": "dogaholic",
                                            "productTermImage": {
                                                "id": "25",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Dogaholic-1.jpg"
                                            }
                                        },
                                        {
                                            "id": "408",
                                            "name": "FARMINA",
                                            "slug": "farmina",
                                            "productTermImage": {
                                                "id": "28",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/Logo-Farmina-Pet-Foods.jpg"
                                            }
                                        },
                                        {
                                            "id": "413",
                                            "name": "FRESH FOR PAWS",
                                            "slug": "fresh-for-paws",
                                            "productTermImage": {
                                                "id": "33",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/logo-1.png"
                                            }
                                        },
                                        {
                                            "id": "415",
                                            "name": "GNAWLERS",
                                            "slug": "gnawlers",
                                            "productTermImage": {
                                                "id": "35",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/GNAWLERS.jpg"
                                            }
                                        },
                                        {
                                            "id": "416",
                                            "name": "GOODIES",
                                            "slug": "goodies",
                                            "productTermImage": {
                                                "id": "36",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/p8vfwl.jpg"
                                            }
                                        },
                                        {
                                            "id": "417",
                                            "name": "Himalaya",
                                            "slug": "himalaya",
                                            "productTermImage": {
                                                "id": "37",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/himalaya-logo.jpg"
                                            }
                                        },
                                        {
                                            "id": "419",
                                            "name": "I Am So",
                                            "slug": "i-am-so",
                                            "productTermImage": {
                                                "id": "39",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/WhatsApp-Image-2020-07-24-at-10.58.16-PM.jpeg"
                                            }
                                        },
                                        {
                                            "id": "420",
                                            "name": "Jerhigh",
                                            "slug": "jerhigh",
                                            "productTermImage": {
                                                "id": "40",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/jer-high-logo-1.png"
                                            }
                                        },
                                        {
                                            "id": "422",
                                            "name": "Kittos",
                                            "slug": "kittos",
                                            "productTermImage": {
                                                "id": "42",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/KITTOS.jpg"
                                            }
                                        },
                                        {
                                            "id": "429",
                                            "name": "ME-O",
                                            "slug": "me-o",
                                            "productTermImage": {
                                                "id": "49",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/plso2i.png"
                                            }
                                        },
                                        {
                                            "id": "437",
                                            "name": "PEDIGREE",
                                            "slug": "pedigree",
                                            "productTermImage": {
                                                "id": "57",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/peddigree-brand.jpg"
                                            }
                                        },
                                        {
                                            "id": "440",
                                            "name": "Petstages",
                                            "slug": "petstages",
                                            "productTermImage": {
                                                "id": "60",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/t6pqmelfhdxudbv1rpjc.png"
                                            }
                                        },
                                        {
                                            "id": "442",
                                            "name": "Pink Paws",
                                            "slug": "pink-paws",
                                            "productTermImage": {
                                                "id": "62",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/logo2606.png"
                                            }
                                        },
                                        {
                                            "id": "443",
                                            "name": "Purina",
                                            "slug": "purina",
                                            "productTermImage": {
                                                "id": "63",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/purina-logo-2B23F55357-seeklogo.com_.png"
                                            }
                                        },
                                        {
                                            "id": "444",
                                            "name": "Rena's recipe",
                                            "slug": "renas-recipe",
                                            "productTermImage": {
                                                "id": "64",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/renas-recipe.png"
                                            }
                                        },
                                        {
                                            "id": "446",
                                            "name": "SHEBA",
                                            "slug": "sheba",
                                            "productTermImage": {
                                                "id": "75",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/61W8TeKpwML._SL1080_-1.jpg"
                                            }
                                        },
                                        {
                                            "id": "448",
                                            "name": "Smart Heart",
                                            "slug": "smart-heart",
                                            "productTermImage": {
                                                "id": "77",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/smart-heart.png"
                                            }
                                        },
                                        {
                                            "id": "453",
                                            "name": "Vet Life",
                                            "slug": "vet-life",
                                            "productTermImage": {
                                                "id": "82",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/0d1b8040feeadaf45337ff0e8d30c8ac.png"
                                            }
                                        },
                                        {
                                            "id": "457",
                                            "name": "WAGGY ZONE",
                                            "slug": "waggy-zone",
                                            "productTermImage": {
                                                "id": "86",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/download-1.jpg"
                                            }
                                        },
                                        {
                                            "id": "459",
                                            "name": "WANPY",
                                            "slug": "wanpy",
                                            "productTermImage": {
                                                "id": "88",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/download.png"
                                            }
                                        },
                                        {
                                            "id": "460",
                                            "name": "Whiskas",
                                            "slug": "whiskas",
                                            "productTermImage": {
                                                "id": "89",
                                                "image": "https://pinkstore.altisinfonet.in/rest/uploads/attributes/terms/whiskas-logo-65FC13F562-seeklogo.com_.png"
                                            }
                                        }
                                    ]
                                }
                            },
                            "menu_item_type": "pages"
                        },
                        {
                            "id": "79",
                            "menu_type_id": "10",
                            "menu_item_id": {
                                "id": "20",
                                "name": "Cart",
                                "link": "#go_cart"
                            },
                            "menu_item_type": "customMenu"
                        },
                        {
                            "id": "80",
                            "menu_type_id": "10",
                            "menu_item_id": {
                                "id": "21",
                                "name": "Check Out",
                                "link": "#go_cart"
                            },
                            "menu_item_type": "customMenu"
                        },
                        {
                            "id": "81",
                            "menu_type_id": "10",
                            "menu_item_id": {
                                "id": "22",
                                "name": "My Account",
                                "link": "/myaccount"
                            },
                            "menu_item_type": "customMenu"
                        },
                        {
                            "id": "82",
                            "menu_type_id": "10",
                            "menu_item_id": {
                                "id": "23",
                                "name": "Offer",
                                "link": "/offer"
                            },
                            "menu_item_type": "customMenu"
                        },
                        {
                            "id": "83",
                            "menu_type_id": "10",
                            "menu_item_id": {
                                "id": "24",
                                "name": "Wishlist",
                                "link": "/wishlist"
                            },
                            "menu_item_type": "customMenu"
                        },
                        {
                            "id": "84",
                            "menu_type_id": "10",
                            "menu_item_id": {
                                "id": "25",
                                "name": "Stores",
                                "link": "/stores-locator"
                            },
                            "menu_item_type": "customMenu"
                        }
                    ]
                }
            }
        }
    } else {
        return staticFalse();
    }
}

function teamOptionSaticResults(): any {
    if (process.env.HOME_STATIC === "true") {
        return {
            "success": true,
            "massage": "Options read successfully",
            "data": {
                "id": "1",
                "office_address": "Main Office Address: AC 102, Salt Lake Sector 1, Kolkata, West Bengal 700064",
                "office_phone": "+91 9147182149",
                "office_emial": "customercare@pinkpaws.co.in",
                "site_logo": "https://pinkstore.altisinfonet.in/rest/uploads/site/864cc5e6-81c9-4983-b11a-4444bf119cfe-.png",
                "site_name": "PinkPaws",
                "support_days": "7 Days",
                "support_time_start": "9 A.M",
                "support_time_end": "9 P.M",
                "support_phone": "9147182149",
                "support_email": "customercare@pinkpaws.co.in",
                "links": "[]"
            }
        }
    } else {
        return staticFalse();
    }
}

function pinrtPayloadError(p: any) {
    console.log("payloadError: ", p);
}


function isEmptyObject(obj: any) {
    return Object.getOwnPropertyNames(obj).length === 0;
}

function getAwbNumber(str: string) {
    if (str) {
        // Define a regular expression to match the AWB number
        const awbRegex = /Awb No: (\w+)/;

        // Use the regex to find the match in the string
        const match = str.match(awbRegex);

        if (match) {
            const awbNumber = match[1]; // The AWB number is in the first capture group
            console.log("AWB Number:", awbNumber);
            return awbNumber;
        } else {
            console.log("AWB Number not found.");
            return false;
        }
    } else {
        return false;
    }
}

async function getRoleId(label: string) {
    try {
        let getRoleId = await prisma.role.findFirst({
            where: {
                label: label
            },
            select: {
                id: true,
                label: true
            }
        });

        let data = {
            success: false
        };

        if (getRoleId?.id) {
            data.success = true
        }

        return {
            ...getRoleId,
            ...data
        }
    } catch (error: any) {
        console.log('error: ', error)
    }
}

async function getShortUrl(url: string) {
    try {
        // console.log("url2--------------", url);

        let getCredentialData = await prisma.adminSetting.findFirst({
            where: {
                setting_id: "_SMS"
            },
            select: {
                id: true,
                setting_id: true,
                metadata: true
            }
        });
        if (getCredentialData && getCredentialData?.id) {
            let credentialDetail = JSON.parse(getCredentialData?.metadata);
            let apikey = credentialDetail?.apikey;
            const response = await axios.post(
                'https://api.textlocal.in/create_shorturl/',
                new URLSearchParams({ apikey: apikey, url: url }),
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                }
            );
            console.log(" response.data.shorturl------>>>>>>>", response.data);
            return response.data.shorturl;

        }
    } catch (error) {
        console.log('error: ', error)
    }
}

async function getStatusId(label: string) {
    try {
        let getStatusId = await prisma.status.findFirst({
            where: {
                title: label
            },
            select: {
                id: true,
                title: true
            }
        });

        let data = {
            success: false
        };

        if (getStatusId?.id) {
            data.success = true
        }

        return {
            ...getStatusId,
            ...data
        }
    } catch (error: any) {
        console.log('error: ', error)
    }
}

async function getStockStatusId(label: string) {
    try {
        let getStockStatusId = await prisma.productStockStatus.findFirst({
            where: {
                title: label
            },
            select: {
                id: true,
                title: true
            }
        });

        let data = {
            success: false
        };

        if (getStockStatusId?.id) {
            data.success = true
        }

        return {
            ...getStockStatusId,
            ...data
        }
    } catch (error: any) {
        console.log('error: ', error)
    }
}

async function getProductTypeId(label: string) {
    try {
        let getRoleId = await prisma.productType.findFirst({
            where: {
                title: label
            },
            select: {
                id: true,
                title: true
            }
        });

        let data = {
            success: false
        };

        if (getRoleId?.id) {
            data.success = true
        }

        return {
            ...getRoleId,
            ...data
        }
    } catch (error: any) {
        console.log('error: ', error)
    }
}

async function getOrderStatusId(label: string) {
    try {
        let getStatusId = await prisma.orderState.findFirst({
            where: {
                title: label
            },
            select: {
                id: true,
            }
        });
        return getStatusId?.id;
    } catch (error: any) {
        console.log('error: ', error)
    }
}

async function getProductCatalogVisibilityId(label: string) {
    try {
        let getProductCatalogVisibilityId = await prisma.productCatalogVisibility.findFirst({
            where: {
                title: label
            },
            select: {
                id: true,
            }
        });

        let data = {
            success: false
        };

        if (getProductCatalogVisibilityId?.id) {
            data.success = true
        }

        return {
            ...getProductCatalogVisibilityId,
            ...data
        }

    } catch (error: any) {
        console.log('error: ', error)
    }
}

async function ImageVerification(image: any) {
    try {
        if (image != null && image != '' && image != undefined) {
            let img = image.replace(`${process.env.BASE_PATH}/`, '');
            const exists = await fs.pathExists(`${img}`);
            image = exists ? image : '';
        }
        return image;
    } catch (error) {
        console.log(error);
    }
}

function hashData(data: string, secret: string): string {
    return createHmac('sha256', secret)
        .update(data)
        .digest('hex');
}

async function getUserInfo(phone: string) {
    try {
        const user = await prisma.user.findFirst({
            where: {
                phone_no: phone
            },
        });
        return user
    } catch (error: any) {
        throw new Error(error?.message);
    }
}

async function getUser(c: string, selected?: any) {
    try {
        const user = await prisma.user.findFirst({
            where: {
                OR: [
                    {
                        email: c
                    },
                    {
                        phone_no: c
                    }
                ]
            },
            select: selected ? selected : {}
        });
        return user
    } catch (error: any) {
        throw new Error(error?.message);
    }
}

async function getAdminSettingMeta(setting_id: string) {
    try {
        const p = prisma.$extends({
            result: {
                adminSetting: {
                    meta_value_parse: {
                        needs: { metadata: true },
                        compute(data) {
                            return JSON.parse(data?.metadata);
                        }
                    }
                }
            }
        })
        const setting = await p.adminSetting.findFirst({
            where: {
                setting_id
            },
            select: {
                meta_value_parse: true
            }
        });
        return setting?.meta_value_parse?.value;;
    } catch (error: any) {
        throw new Error(error?.message);
    }
}


export {
    generateRandomUsername,
    generateOTP,
    getRoleId,
    getStatusId,
    getProductTypeId,
    updatedData,
    getStatusIdWithName,
    aiPlural,
    getStaticHomeResults,
    getStaticHomeBannerResults,
    getStaticHomeBestSellerBannerResults,
    getStaticHomeCategoryDataResults,
    getMenuStaticResults,
    teamOptionSaticResults,
    pinrtPayloadError,
    isEmptyObject,
    getAwbNumber,
    getShortUrl,
    getStockStatusId,
    getOrderStatusId,
    ImageVerification,
    hashData,
    // getTemplates,
    getUser,
    getUserInfo,
    generateUsername,
    getAdminSettingMeta,
    getProductCatalogVisibilityId
}