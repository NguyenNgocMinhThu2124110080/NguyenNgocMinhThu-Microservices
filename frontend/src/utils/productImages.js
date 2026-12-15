const SKU_IMAGE_MAP = {
  "SKU-HH-TCC": "/images/products/mi-hao-hao-tom-chua-cay.jpg",
  "SKU-HH-STH": "/images/products/mi-hao-hao-sa-te-hanh.jpg",
  "SKU-DN-PB": "/images/products/pho-bo-de-nhat.jpg",
  "SKU-CC-24L": "/images/products/thung-coca-cola-24-lon.jpg",
  "SKU-TX-500": "/images/products/tra-xanh-khong-do-500ml.jpg",
  "SKU-LV-500": "/images/products/nuoc-suoi-lavie-500ml.jpg",
  "SKU-NC-180": "/images/products/ca-phe-sua-da-nescafe-lon.jpg",
  "SKU-VNM-48": "/images/products/thung-sua-tuoi-vinamilk-48.jpg",
  "SKU-TH-1L": "/images/products/sua-tuoi-th-true-milk-1l.jpg",
  "SKU-NSPN-380": "/images/products/sua-dac-ngoi-sao-phuong-nam.png",
  "SKU-VNM-SC4": "/images/products/sua-chua-vinamilk-4-hu.png",
  "SKU-CS-NM500": "/images/products/nuoc-mam-chinsu-500ml.jpg",
  "SKU-CS-TO250": "/images/products/tuong-ot-chinsu-250g.png",
  "SKU-CS-HN400": "/images/products/hat-nem-chinsu-400g.png",
  "SKU-BBC-384": "/images/products/banh-quy-bo-bibica-384g.webp",
};

const NAME_IMAGE_RULES = [
  { keywords: ["tom chua cay"], path: SKU_IMAGE_MAP["SKU-HH-TCC"] },
  { keywords: ["sa te hanh"], path: SKU_IMAGE_MAP["SKU-HH-STH"] },
  { keywords: ["pho bo", "de nhat"], path: SKU_IMAGE_MAP["SKU-DN-PB"] },
  { keywords: ["coca-cola", "coca cola"], path: SKU_IMAGE_MAP["SKU-CC-24L"] },
  { keywords: ["tra xanh", "khong do"], path: SKU_IMAGE_MAP["SKU-TX-500"] },
  { keywords: ["lavie", "nuoc suoi"], path: SKU_IMAGE_MAP["SKU-LV-500"] },
  { keywords: ["nescafe", "ca phe sua"], path: SKU_IMAGE_MAP["SKU-NC-180"] },
  { keywords: ["thung", "vinamilk"], path: SKU_IMAGE_MAP["SKU-VNM-48"] },
  { keywords: ["sua tuoi vinamilk", "48 hop"], path: SKU_IMAGE_MAP["SKU-VNM-48"] },
  { keywords: ["th true milk"], path: SKU_IMAGE_MAP["SKU-TH-1L"] },
  { keywords: ["ngoi sao phuong nam", "sua dac"], path: SKU_IMAGE_MAP["SKU-NSPN-380"] },
  { keywords: ["sua chua"], path: SKU_IMAGE_MAP["SKU-VNM-SC4"] },
  { keywords: ["nuoc mam"], path: SKU_IMAGE_MAP["SKU-CS-NM500"] },
  { keywords: ["tuong ot"], path: SKU_IMAGE_MAP["SKU-CS-TO250"] },
  { keywords: ["hat nem"], path: SKU_IMAGE_MAP["SKU-CS-HN400"] },
  { keywords: ["banh quy", "bibica"], path: SKU_IMAGE_MAP["SKU-BBC-384"] },
];

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .trim();
}

export function getProductImageUrl(product) {
  if (!product) return "/images/default-product.jpg";

  if (product.imageUrl && String(product.imageUrl).trim()) {
    return String(product.imageUrl).trim();
  }
  if (Array.isArray(product.imageUrls) && product.imageUrls.length > 0 && product.imageUrls[0]) {
    return String(product.imageUrls[0]).trim();
  }

  const skuKey = String(product.sku || "").trim().toUpperCase();
  if (skuKey && SKU_IMAGE_MAP[skuKey]) {
    return SKU_IMAGE_MAP[skuKey];
  }

  const normalizedName = normalizeText(product.name);
  if (normalizedName) {
    for (const rule of NAME_IMAGE_RULES) {
      if (rule.keywords.every((kw) => normalizedName.includes(kw))) {
        return rule.path;
      }
    }
    for (const rule of NAME_IMAGE_RULES) {
      if (rule.keywords.some((kw) => normalizedName.includes(kw))) {
        return rule.path;
      }
    }
  }

  return "/images/default-product.jpg";
}
