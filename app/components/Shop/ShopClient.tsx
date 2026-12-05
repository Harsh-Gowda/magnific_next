
"use client";

import { useMemo, useState, type FormEvent } from "react";

type Category = {
  id: number;
  name: string;
  slug: string;
  count: number;
  parent?: number;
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

type ShopProps = {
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

const WHATSAPP_NUMBER = "91XXXXXXXXXX"; // Replace with Magnific's WhatsApp number
const WORDPRESS_URL = "http://magnificnext.local";

export default function ShopClient({
  shop_content,
  categories,
  products,
  seo_content,
}: ShopProps) {

  const [collection, setCollection] = useState<"fans" | "lights">("fans");
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("default");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [desktopFiltersOpen, setDesktopFiltersOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [enquiryProduct, setEnquiryProduct] = useState<Product | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerMessage, setCustomerMessage] = useState("");

  const [cartMessage, setCartMessage] = useState("");
  const [addingProduct, setAddingProduct] = useState<number | null>(null);

  // Category helpers: identify a collection by its own name/slug or an ancestor.
  // This is important when products are assigned to child categories such as
  // "Ceiling Fans" while "Designer Fans" is the parent category.
  const categoryMap = useMemo(
    () => new Map<number, Category>(categories.map((category) => [category.id, category] as const)),
    [categories]
  );

  function matchesCollectionName(category: Category) {
    const name = category.name.toLowerCase();
    const slug = category.slug.toLowerCase();

    return collection === "fans"
      ? name.includes("fan") || slug.includes("fan")
      : name.includes("light") ||
          slug.includes("light") ||
          name.includes("chandelier") ||
          slug.includes("chandelier") ||
          name.includes("lamp") ||
          slug.includes("lamp");
  }

  function categoryBelongsToCollection(category: Category) {
    let current: Category | undefined = category;
    const visited = new Set<number>();

    while (current && !visited.has(current.id)) {
      if (matchesCollectionName(current)) return true;
      visited.add(current.id);
      current = current.parent ? categoryMap.get(current.parent) : undefined;
    }

    return false;
  }

  const collectionCategories = useMemo(
    () => categories.filter(categoryBelongsToCollection),
    [categories, collection, categoryMap]
  );

  const collectionCategoryIds = useMemo(
    () => new Set(collectionCategories.map((category) => category.id)),
    [collectionCategories]
  );

  // Only show top-level categories for this collection; their children render below.
  const rootCategories = collectionCategories.filter(
    (category) =>
      !category.parent || !collectionCategoryIds.has(category.parent)
  );

  function getCategoryAndDescendantIds(categoryId: number): number[] {
    const ids = [categoryId];
    const children = collectionCategories.filter(
      (category) => category.parent === categoryId
    );

    children.forEach((child) => {
      ids.push(...getCategoryAndDescendantIds(child.id));
    });

    return ids;
  }

  function toggleCategory(categoryId: number) {
    setSelectedCategories((current) =>
      current.includes(categoryId)
        ? current.filter((id) => id !== categoryId)
        : [...current, categoryId]
    );
  }

  function clearFilters() {
    setSelectedCategories([]);
    setSearch("");
    setMinPrice("");
    setMaxPrice("");
    setSort("default");
  }

  // Filter and sort products using collection ancestry and category descendants.
  const filteredProducts = useMemo(() => {
    const selectedCategoryIds = new Set<number>();

    selectedCategories.forEach((categoryId) => {
      getCategoryAndDescendantIds(categoryId).forEach((id) =>
        selectedCategoryIds.add(id)
      );
    });

    let result = products.filter((product) => {
      const productCategoryIds = (product.categories || []).map(
        (category) => category.id
      );

      const isCollectionProduct = productCategoryIds.some((id) =>
        collectionCategoryIds.has(id)
      );

      const matchesCategory =
        selectedCategoryIds.size === 0 ||
        productCategoryIds.some((id) => selectedCategoryIds.has(id));

      const matchesSearch = product.name
        .toLowerCase()
        .includes(search.toLowerCase().trim());

      const price = Number(String(product.price || "0").replace(/[^0-9.]/g, ""));
      const matchesMinPrice =
        minPrice === "" || price >= Number(minPrice);
      const matchesMaxPrice =
        maxPrice === "" || price <= Number(maxPrice);

      return (
        isCollectionProduct &&
        matchesCategory &&
        matchesSearch &&
        matchesMinPrice &&
        matchesMaxPrice
      );
    });

    if (sort === "low") {
      result.sort(
        (a, b) =>
          Number(String(a.price).replace(/[^0-9.]/g, "")) -
          Number(String(b.price).replace(/[^0-9.]/g, ""))
      );
    }

    if (sort === "high") {
      result.sort(
        (a, b) =>
          Number(String(b.price).replace(/[^0-9.]/g, "")) -
          Number(String(a.price).replace(/[^0-9.]/g, ""))
      );
    }

    if (sort === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [
    products,
    collectionCategoryIds,
    selectedCategories,
    search,
    minPrice,
    maxPrice,
    sort,
    collectionCategories,
  ]);

  // Render nested category checkboxes for both desktop and mobile filters.
  function renderCategoryTree(parentId: number | null = null, level = 0) {
    return collectionCategories
      .filter((category) =>
        parentId === null
          ? rootCategories.some((root) => root.id === category.id)
          : category.parent === parentId
      )
      .map((category) => {
        const children = collectionCategories.filter(
          (item) => item.parent === category.id
        );

        return (
          <div key={category.id} className="space-y-2">
            <label
              className="flex items-start gap-2 text-sm text-[#4c554e] cursor-pointer"
              style={{ paddingLeft: `${level * 14}px` }}
            >
              <input
                type="checkbox"
                checked={selectedCategories.includes(category.id)}
                onChange={() => toggleCategory(category.id)}
                className="mt-1 accent-[#34453b]"
              />
              <span className={level === 0 ? "font-medium text-[#292e29]" : ""}>
                {category.name}
                <span className="ml-1 text-xs text-gray-400">
                  ({category.count})
                </span>
              </span>
            </label>
            {children.length > 0 && renderCategoryTree(category.id, level + 1)}
          </div>
        );
      });
  }

  function renderFilterContents() {
    return (
      <div className="space-y-7">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold tracking-wide">Categories</h3>
            <button
              type="button"
              onClick={() => setSelectedCategories([])}
              className="text-xs text-gray-500 underline"
            >
              Clear
            </button>
          </div>
          {rootCategories.length > 0 ? (
            <div className="space-y-4">{renderCategoryTree()}</div>
          ) : (
            <p className="text-xs text-gray-500">
              No matching categories found. Check the category names and parent IDs in WordPress.
            </p>
          )}
        </div>

        <div className="border-t border-gray-200 pt-6">
          <h3 className="text-sm font-semibold tracking-wide mb-4">Price Range</h3>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-gray-500">
              Min (₹)
              <input
                type="number"
                min="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="0"
                className="mt-2 w-full min-w-0 rounded border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#34453b]"
              />
            </label>
            <label className="text-xs text-gray-500">
              Max (₹)
              <input
                type="number"
                min="0"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Any"
                className="mt-2 w-full min-w-0 rounded border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#34453b]"
              />
            </label>
          </div>
        </div>

        <button
          type="button"
          onClick={clearFilters}
          className="w-full border border-[#34453b] text-[#34453b] py-2.5 text-sm hover:bg-[#34453b] hover:text-white transition"
        >
          Clear All Filters
        </button>
      </div>
    );
  }


  // Switch between Fans and Lights
  function changeCollection(value: "fans" | "lights") {
    setCollection(value);
    setSelectedCategories([]);
    setSearch("");
    setMinPrice("");
    setMaxPrice("");
    setSort("default");
    setCartMessage("");
  }


  // Add lighting product to WooCommerce cart
  async function addToCart(product: Product) {

    setAddingProduct(product.id);
    setCartMessage("");

    try {

      // Get the WooCommerce cart session and nonce
      const cartResponse = await fetch(
        `${WORDPRESS_URL}/wp-json/wc/store/v1/cart`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      if (!cartResponse.ok) {
        throw new Error("Unable to connect to the WooCommerce cart.");
      }

      const nonce = cartResponse.headers.get("Nonce");

      if (!nonce) {
        throw new Error(
          "WooCommerce cart nonce is missing. Check Store API configuration."
        );
      }

      // Add product to cart
      const response = await fetch(
        `${WORDPRESS_URL}/wp-json/wc/store/v1/cart/add-item`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Nonce: nonce,
          },
          body: JSON.stringify({
            id: product.id,
            quantity: 1,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Could not add product to cart.");
      }

      setCartMessage(`${product.name} added to cart successfully.`);

    } catch (error) {

      setCartMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );

    } finally {

      setAddingProduct(null);

    }
  }


  // Submit fan enquiry through WhatsApp
  function submitEnquiry(e: FormEvent<HTMLFormElement>) {

    e.preventDefault();

    const message = `
Product Enquiry - Magnific

Product: ${enquiryProduct?.name}
Product Price: ${enquiryProduct?.price}

Customer Name: ${customerName}
Phone: ${customerPhone}

Message: ${customerMessage}
    `;

    const whatsappURL =
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

    window.open(whatsappURL, "_blank");

  }


  return (

    <main className="bg-white text-[#292e29] min-h-screen">

      {/* 1. SHOP BANNER */}

      <section className="bg-[#f3f3ef] md:py-16">

        <div className="max-w-[1500px] mx-auto px-5 md:px-12 py-12 md:py-16">

          <p className="text-xs tracking-[0.25em] uppercase text-[#758078] mb-4">
            MAGNIFIC / COLLECTION
          </p>

          <h1 className="text-3xl md:text-5xl font-serif tracking-tight">
            Explore Our Collection
          </h1>

          <p className="text-sm md:text-base text-gray-600 max-w-2xl mt-4 leading-7">
            Discover premium designer ceiling fans and decorative lighting
            from Magnific. Explore modern designs that bring together
            functionality, comfort and elegance for your interiors.
          </p>

        </div>

      </section>


      {/* 2. COLLECTION SWITCH */}

     <section className="max-w-[1500px] mx-auto px-5 md:px-12 pt-10">

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">

          <div>
            <p className="text-xs uppercase tracking-widest text-gray-400">
              Shop by collection
            </p>

            <h2 className="text-2xl font-serif mt-2">
              Find Your Perfect Design
            </h2>
          </div>

          <div className="flex p-1 bg-[#f1f1ed] rounded-full w-full sm:w-fit">

            <button
              onClick={() => changeCollection("fans")}
              className={`flex-1 sm:w-32 py-3 rounded-full text-sm font-medium transition ${
                collection === "fans"
                  ? "bg-[#34453b] text-white shadow-sm"
                  : "text-gray-600 hover:text-black"
              }`}
            >
              Designer Fans
            </button>

            <button
              onClick={() => changeCollection("lights")}
              className={`flex-1 sm:w-32 py-3 rounded-full text-sm font-medium transition ${
                collection === "lights"
                  ? "bg-[#34453b] text-white shadow-sm"
                  : "text-gray-600 hover:text-black"
              }`}
            >
              Decorative Lights
            </button>

          </div>

        </div>

      </section> 


      {/* 3. SEARCH, FILTER SIDEBAR AND PRODUCT GRID */}
      <section className="max-w-[1500px] mx-auto px-5 md:px-12 mt-10">
        {/* Search and sorting toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
          <div className="flex items-center gap-3 flex-1">
            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:max-w-sm border border-gray-200 rounded-full px-5 py-3 text-sm outline-none focus:border-[#34453b]"
            />

            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden shrink-0 flex items-center gap-2 border border-gray-200 rounded-full px-4 py-3 text-sm"
            >
              <span>Filters</span>
              <span aria-hidden="true">☷</span>
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4">
            <p className="text-sm text-gray-500 whitespace-nowrap">
              Showing {filteredProducts.length} products
            </p>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="max-w-[180px] border border-gray-200 bg-white rounded-full px-4 py-3 text-sm outline-none"
              aria-label="Sort products"
            >
              <option value="default">Sort: Default</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
            </select>
          </div>
        </div>

        <div className="flex items-start gap-0">
          {/* Desktop hover-expand sidebar */}
          <aside
            onMouseEnter={() => setDesktopFiltersOpen(true)}
            onMouseLeave={() => setDesktopFiltersOpen(false)}
            onFocus={() => setDesktopFiltersOpen(true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDesktopFiltersOpen(false);
              }
            }}
            className={`hidden lg:block relative shrink-0 self-stretch transition-[width] duration-300 ease-in-out ${
              desktopFiltersOpen ? "w-[270px] mr-7" : "w-0 mr-0"
            }`}
          >
            <div className="sticky top-24">
              {!desktopFiltersOpen ? (
                <button
                  type="button"
                  onMouseEnter={() => setDesktopFiltersOpen(true)}
                  onFocus={() => setDesktopFiltersOpen(true)}
                  aria-label="Expand product filters"
                  className="absolute left-0 top-0 z-30 w-[54px] min-h-[54px] flex flex-col items-center justify-center gap-1 border border-gray-200 bg-white text-[#34453b] hover:bg-[#f3f3ef] transition"
                >
                  <span className="text-xl" aria-hidden="true">☷</span>
                  <span className="text-[10px] uppercase tracking-wider">Filter</span>
                </button>
              ) : (
                <div className="border border-gray-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="font-serif text-xl">Filters</h2>
                    <button
                      type="button"
                      onClick={() => setDesktopFiltersOpen(false)}
                      className="text-gray-400 hover:text-black text-xl"
                      aria-label="Collapse filters"
                    >
                      ×
                    </button>
                  </div>
                  {renderFilterContents()}
                </div>
              )}
            </div>
          </aside>

          {/* Products expand to full available width when sidebar is collapsed */}
          <div className="min-w-0 flex-1">
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 md:gap-x-6 gap-y-10">
                {filteredProducts.map((product) => (
                  <article key={product.id} className="group min-w-0">
                    {/* PRODUCT IMAGE AND SLIDING ACTION */}
                    <div className="relative aspect-square bg-[#f5f5f1] overflow-hidden">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-contain p-3 md:p-5 transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                          Image unavailable
                        </div>
                      )}

                      {/* Desktop hover action */}
                      <div className="hidden md:block absolute bottom-0 left-0 right-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out">
                        {collection === "fans" ? (
                          <button
                            onClick={() => setEnquiryProduct(product)}
                            className="w-full bg-[#34453b] text-white py-3 text-xs md:text-sm font-medium hover:bg-[#26352c] transition"
                          >
                            Send Enquiry
                          </button>
                        ) : (
                          <button
                            onClick={() => addToCart(product)}
                            disabled={addingProduct === product.id}
                            className="w-full bg-[#34453b] text-white py-3 text-xs md:text-sm font-medium hover:bg-[#26352c] transition disabled:opacity-60"
                          >
                            {addingProduct === product.id ? "Adding..." : "Add to Cart"}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* PRODUCT DETAILS */}
                    <div className="pt-3">
                      <h3 className="text-sm md:text-base font-medium leading-snug">
                        {product.name}
                      </h3>

                      <div
                        className="text-sm font-medium mt-2"
                        dangerouslySetInnerHTML={{
                          __html: product.price_html || `₹${product.price}`,
                        }}
                      />

                      <p className="text-xs text-gray-500 mt-2 line-clamp-2 leading-relaxed">
                        {product.short_description?.replace(/<[^>]*>/g, "").trim()}
                      </p>

                      {/* Mobile action: hover isn't reliable on touchscreens */}
                      <div className="mt-3 md:hidden">
                        {collection === "fans" ? (
                          <button
                            onClick={() => setEnquiryProduct(product)}
                            className="w-full border border-[#34453b] text-[#34453b] py-2 text-xs"
                          >
                            Send Enquiry
                          </button>
                        ) : (
                          <button
                            onClick={() => addToCart(product)}
                            disabled={addingProduct === product.id}
                            className="w-full bg-[#34453b] text-white py-2 text-xs disabled:opacity-60"
                          >
                            {addingProduct === product.id ? "Adding..." : "Add to Cart"}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="py-24 text-center">
                <h3 className="text-2xl font-serif">No Products Found</h3>
                <p className="text-sm text-gray-500 mt-3">
                  Try selecting another collection or clearing your filters.
                </p>
                <button
                  onClick={clearFilters}
                  className="mt-5 underline text-sm"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        </div>

        {cartMessage && (
          <p role="status" className="mt-6 text-sm text-center text-[#34453b]">
            {cartMessage}
          </p>
        )}
      </section>

      {/* MOBILE FILTER DRAWER */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-[90] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Product filters"
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileFiltersOpen(false)}
            aria-label="Close filters"
          />
          <div className="absolute right-0 top-0 h-full w-[min(88vw,380px)] bg-white shadow-2xl overflow-y-auto p-5">
            <div className="flex items-center justify-between mb-8">
              <h2 className="font-serif text-2xl">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="text-2xl text-gray-500"
                aria-label="Close filter drawer"
              >
                ×
              </button>
            </div>
            {renderFilterContents()}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="w-full mt-6 bg-[#34453b] text-white py-3 text-sm"
            >
              Show {filteredProducts.length} Products
            </button>
          </div>
        </div>
      )}

      {/* 5. SEO DESCRIPTION */}

      {seo_content.description && (

        <section className="bg-[#f3f3ef]">

          <div className="max-w-5xl mx-auto px-5 md:px-12 py-16 md:py-20">

            <p className="text-xs uppercase tracking-[0.25em] text-gray-500 mb-5">
              ABOUT MAGNIFIC
            </p>

            <h2 className="text-2xl md:text-4xl font-serif mb-7">
              {seo_content.title}
            </h2>

            <div
              className="text-sm md:text-base text-gray-600 leading-8 shop-seo-content"
              dangerouslySetInnerHTML={{
                __html: seo_content.description,
              }}
            />

          </div>

        </section>

      )}


      {/* 6. FAN ENQUIRY MODAL */}

      {enquiryProduct && (

        <div
          className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4"
          onClick={() => setEnquiryProduct(null)}
        >

          <div
            className="bg-white w-full max-w-lg p-6 md:p-8 rounded-sm shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="flex justify-between items-start mb-6">

              <div>
                <p className="text-xs uppercase tracking-widest text-gray-400">
                  Product Enquiry
                </p>

                <h2 className="text-2xl font-serif mt-2">
                  Send an Enquiry
                </h2>
              </div>

              <button
                onClick={() => setEnquiryProduct(null)}
                className="text-2xl text-gray-500"
                aria-label="Close enquiry form"
              >
                ×
              </button>

            </div>


            <div className="bg-[#f5f5f1] p-4 mb-6">

              <p className="text-sm font-medium">
                {enquiryProduct.name}
              </p>

              <p className="text-sm text-gray-500 mt-1">
                ₹{enquiryProduct.price}
              </p>

            </div>


            <form onSubmit={submitEnquiry} className="space-y-4">

              <div>
                <label className="block text-sm mb-2">
                  Your Name
                </label>

                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full border border-gray-300 p-3 text-sm outline-none focus:border-[#34453b]"
                />
              </div>


              <div>
                <label className="block text-sm mb-2">
                  Phone Number
                </label>

                <input
                  required
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Enter your phone number"
                  className="w-full border border-gray-300 p-3 text-sm outline-none focus:border-[#34453b]"
                />
              </div>


              <div>
                <label className="block text-sm mb-2">
                  Your Message
                </label>

                <textarea
                  rows={3}
                  value={customerMessage}
                  onChange={(e) => setCustomerMessage(e.target.value)}
                  placeholder="I'm interested in this product..."
                  className="w-full border border-gray-300 p-3 text-sm outline-none focus:border-[#34453b]"
                />
              </div>


              <button
                type="submit"
                className="w-full bg-[#34453b] text-white py-3 text-sm font-medium hover:bg-[#26352c] transition"
              >
                Continue to WhatsApp
              </button>

            </form>

          </div>

        </div>

      )}

    </main>

  );

}
