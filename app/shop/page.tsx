
import ShopClient from "../components/Shop/ShopClient";

type Category = {
  id: number;
  name: string;
  slug: string;
  count: number;
};

type Product = {
  id: number;
  name: string;
  slug: string;
  price: string;
  price_html: string;
  short_description: string;
  description: string;
  image: string;
  categories: Category[];
};

type ShopData = {
  shop_content: {
    title: string;
    subtitle: string;
  };
  categories: Category[];
  products: Product[];
  product_count: number;
  seo_content: {
    title: string;
    description: string;
  };
};

async function getShop(): Promise<ShopData> {

  const res = await fetch(
    "http://magnificnext.local/wp-json/magnific/v1/shop",
    {
      cache: "no-store",
    }
  );

  if (!res.ok) {
    throw new Error("Failed to fetch shop data");
  }

  return res.json();
}

export default async function ShopPage() {

  const shop = await getShop();

  return (
    <ShopClient
      shop_content={shop.shop_content}
      categories={shop.categories || []}
      products={shop.products || []}
      product_count={shop.product_count || 0}
      seo_content={shop.seo_content}
    />
  );

}
