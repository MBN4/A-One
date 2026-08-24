import { prisma } from "../server/db/prisma";
import * as bcrypt from "bcrypt";

async function main() {
  console.log("Starting database seed...");

  // 1. Seed AdminUser
  const adminEmail = "admin@skinstore.test";
  const adminPlaintextPassword = "admin-secure-password-123";
  const passwordHash = await bcrypt.hash(adminPlaintextPassword, 10);

  const admin = await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: { passwordHash },
    create: {
      email: adminEmail,
      passwordHash,
      role: "admin",
    },
  });
  console.log(`Seeded AdminUser: ${admin.email}`);

  // 2. Seed Brands
  const brands = [
    { slug: "anua", name: "Anua", description: "Soothing skincare focused on natural ingredients.", logoUrl: "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&q=80&w=200", metaTitle: "Shop Anua Skincare", metaDescription: "Discover Anua products featuring heartleaf and other soothing extracts." },
    { slug: "cerave", name: "Cerave", description: "Dermatologist-developed skincare with essential ceramides.", logoUrl: "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&q=80&w=200", metaTitle: "Shop CeraVe Products", metaDescription: "Restore your skin barrier with CeraVe cleansers and moisturizers." },
    { slug: "medicube", name: "Medicube", description: "Clinical dermo-cosmetic brand offering solutions for sensitive skin.", logoUrl: "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&q=80&w=200", metaTitle: "Shop Medicube Online", metaDescription: "Explore high-performance skincare solutions from Medicube." },
    { slug: "beauty-of-joseon", name: "Beauty of Joseon", description: "Modern skincare inspired by traditional Korean herbal medicine.", logoUrl: "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&q=80&w=200", metaTitle: "Beauty of Joseon Hanbang Skincare", metaDescription: "Clean and traditional Korean remedies for glowing skin." },
    { slug: "cosrx", name: "Cosrx", description: "Effective, skin-friendly solutions for various skin concerns.", logoUrl: "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&q=80&w=200", metaTitle: "Shop COSRX Products", metaDescription: "COSRX snail mucin and gentle cleansers for hydrated skin." },
    { slug: "axis-y", name: "Axis-Y", description: "Climate-inspired skincare designed for modern lifestyles.", logoUrl: "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&q=80&w=200", metaTitle: "Axis-Y Climate-Inspired Skincare", metaDescription: "Cruelty-free, vegan skincare targeted for acne-prone skin." },
    { slug: "the-ordinary", name: "The Ordinary", description: "Clinical formulations with integrity, focus on single-ingredient serums.", logoUrl: "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&q=80&w=200", metaTitle: "Shop The Ordinary Skincare", metaDescription: "High-quality, simple, active skincare formulations." },
    { slug: "cetaphil", name: "Cetaphil", description: "Gentle skincare solutions recommended by dermatologists.", logoUrl: "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&q=80&w=200", metaTitle: "Cetaphil Gentle Skincare", metaDescription: "Cleanse and moisturize sensitive skin with dermatologist recommended Cetaphil." },
  ];

  const brandIdMap: Record<string, string> = {};
  for (const b of brands) {
    const brandRecord = await prisma.brand.upsert({
      where: { slug: b.slug },
      update: {
        name: b.name,
        description: b.description,
        logoUrl: b.logoUrl,
        metaTitle: b.metaTitle,
        metaDescription: b.metaDescription,
      },
      create: b,
    });
    brandIdMap[b.slug] = brandRecord.id;
  }
  console.log(`Seeded ${brands.length} Brands`);

  // 3. Seed Collections
  const collections = [
    // Categories
    { slug: "cleanser", title: "Cleanser", type: "CATEGORY" as const, imageUrl: "https://images.unsplash.com/photo-1617897903246-719242758050?auto=format&fit=crop&q=80&w=400", description: "Gentle face washes and cleansing oils.", metaTitle: "Shop Cleansers", metaDescription: "Browse our collection of facial cleansers." },
    { slug: "serums", title: "Serums", type: "CATEGORY" as const, imageUrl: "https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&q=80&w=400", description: "Concentrated active serums for target concerns.", metaTitle: "Active Face Serums", metaDescription: "Nourish and treat your skin with active serums." },
    { slug: "sunscreen", title: "Sunscreen", type: "CATEGORY" as const, imageUrl: "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&q=80&w=400", description: "Essential UV protection for daily wear.", metaTitle: "Daily Sunscreens", metaDescription: "Protect your skin from UV rays with daily sunscreens." },
    { slug: "toners", title: "Toners", type: "CATEGORY" as const, imageUrl: "https://images.unsplash.com/photo-1608248597481-496100c80836?auto=format&fit=crop&q=80&w=400", description: "Hydrating and prepping skin toners.", metaTitle: "Hydrating Skin Toners", metaDescription: "Hydrate and prep your skin for maximum absorption." },
    { slug: "moisturizer", title: "Moisturizer", type: "CATEGORY" as const, imageUrl: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80&w=400", description: "Barrier repair and hydrating lotions.", metaTitle: "Face Moisturizers", metaDescription: "Hydrating creams and gels for all skin types." },
    { slug: "masks", title: "Masks", type: "CATEGORY" as const, imageUrl: "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&q=80&w=400", description: "Weekly treatment sheet and clay masks.", metaTitle: "Weekly Treatment Masks", metaDescription: "Pamper your skin with sheet masks and wash-off treatments." },
    
    // Custom Collection
    { slug: "k-beauty", title: "K-Beauty", type: "CUSTOM" as const, imageUrl: "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&q=80&w=400", description: "Imported premium Korean skincare products.", metaTitle: "K-Beauty Skincare Collection", metaDescription: "Get the famous Korean glass skin look with authentic K-beauty products." },

    // Brand Collections
    { slug: "brand-anua", title: "Anua Collection", type: "BRAND" as const, description: "All products from Anua.", metaTitle: "Anua Products Collection" },
    { slug: "brand-cerave", title: "Cerave Collection", type: "BRAND" as const, description: "All products from Cerave.", metaTitle: "CeraVe Products Collection" },
    { slug: "brand-medicube", title: "Medicube Collection", type: "BRAND" as const, description: "All products from Medicube.", metaTitle: "Medicube Products Collection" },
    { slug: "brand-beauty-of-joseon", title: "Beauty of Joseon Collection", type: "BRAND" as const, description: "All products from Beauty of Joseon.", metaTitle: "Beauty of Joseon Products Collection" },
    { slug: "brand-cosrx", title: "Cosrx Collection", type: "BRAND" as const, description: "All products from Cosrx.", metaTitle: "COSRX Products Collection" },
    { slug: "brand-axis-y", title: "Axis-Y Collection", type: "BRAND" as const, description: "All products from Axis-Y.", metaTitle: "Axis-Y Products Collection" },
    { slug: "brand-the-ordinary", title: "The Ordinary Collection", type: "BRAND" as const, description: "All products from The Ordinary.", metaTitle: "The Ordinary Products Collection" },
    { slug: "brand-cetaphil", title: "Cetaphil Collection", type: "BRAND" as const, description: "All products from Cetaphil.", metaTitle: "Cetaphil Products Collection" },
  ];

  const collectionIdMap: Record<string, string> = {};
  for (const col of collections) {
    const colRecord = await prisma.collection.upsert({
      where: { slug: col.slug },
      update: {
        title: col.title,
        type: col.type,
        imageUrl: col.imageUrl || null,
        description: col.description || null,
        metaTitle: col.metaTitle || null,
        metaDescription: col.metaDescription || null,
      },
      create: col,
    });
    collectionIdMap[col.slug] = colRecord.id;
  }
  console.log(`Seeded ${collections.length} Collections`);

  // 4. Seed Products
  const products = [
    {
      slug: "anua-heartleaf-77-soothing-toner",
      title: "Anua Heartleaf 77% Soothing Toner",
      description: "A highly moisturizing and soothing toner infused with 77% heartleaf extract to calm redness and irritated skin.",
      metaTitle: "Anua Heartleaf 77% Soothing Toner (250ml)",
      metaDescription: "Hydrating, soothing toner with 77% heartleaf extract. Calms sensitive and acne-prone skin.",
      brandSlug: "anua",
      price: 450000,
      compareAtPrice: 500000,
      sku: "ANUA-HL-TONER",
      status: "ACTIVE" as const,
      images: [
        { url: "https://images.unsplash.com/photo-1608248597481-496100c80836?auto=format&fit=crop&q=80&w=400", alt: "Anua Heartleaf Toner Front", position: 0 },
        { url: "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&q=80&w=400", alt: "Anua Heartleaf Toner Texture", position: 1 },
      ],
      collections: ["toners", "brand-anua", "k-beauty"],
    },
    {
      slug: "anua-heartleaf-pore-control-cleansing-oil",
      title: "Anua Heartleaf Pore Control Cleansing Oil",
      description: "Non-comedogenic oil cleanser that effectively removes makeup, sebum, and blackheads without blocking pores.",
      metaTitle: "Anua Heartleaf Pore Control Cleansing Oil (200ml)",
      metaDescription: "Gentle oil cleanser formulated with heartleaf extract to deep cleanse pores and remove stubborn makeup.",
      brandSlug: "anua",
      price: 480000,
      compareAtPrice: null,
      sku: "ANUA-HL-OIL",
      status: "ACTIVE" as const,
      images: [
        { url: "https://images.unsplash.com/photo-1617897903246-719242758050?auto=format&fit=crop&q=80&w=400", alt: "Anua Cleansing Oil Bottle", position: 0 },
      ],
      collections: ["cleanser", "brand-anua", "k-beauty"],
    },
    {
      slug: "cerave-hydrating-cleanser",
      title: "CeraVe Hydrating Cleanser",
      description: "Cleanses, hydrates and helps restore the protective skin barrier with 3 essential ceramides and hyaluronic acid.",
      metaTitle: "CeraVe Hydrating Facial Cleanser for Normal to Dry Skin",
      metaDescription: "Non-foaming face wash that cleanses and moisturizes without stripping natural skin moisture.",
      brandSlug: "cerave",
      price: 380000,
      compareAtPrice: 420000,
      sku: "CERA-HY-CLEAN",
      status: "ACTIVE" as const,
      images: [
        { url: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&q=80&w=400", alt: "CeraVe Hydrating Cleanser", position: 0 },
      ],
      collections: ["cleanser", "brand-cerave"],
    },
    {
      slug: "cerave-moisturizing-cream",
      title: "CeraVe Moisturizing Cream",
      description: "Rich moisturizing cream that provides 24-hour hydration and helps restore the skin's protective barrier.",
      metaTitle: "CeraVe Moisturizing Cream (454g)",
      metaDescription: "Thick moisturizing cream with ceramides for dry to very dry skin on face and body.",
      brandSlug: "cerave",
      price: 460000,
      compareAtPrice: null,
      sku: "CERA-MC-CREAM",
      status: "ACTIVE" as const,
      images: [
        { url: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80&w=400", alt: "CeraVe Moisturizing Cream Tub", position: 0 },
      ],
      collections: ["moisturizer", "brand-cerave"],
    },
    {
      slug: "medicube-zero-pore-pad-2-0",
      title: "Medicube Zero Pore Pad 2.0",
      description: "Clinically proven peeling pads to clear impurities, tighten pores, and regulate sebum production.",
      metaTitle: "Medicube Zero Pore Pad 2.0 (70 pads)",
      metaDescription: "Dual-textured exfoliating toner pads formulated with AHA/BHA to minimize pores.",
      brandSlug: "medicube",
      price: 550000,
      compareAtPrice: 600000,
      sku: "MEDI-ZP-PAD",
      status: "ACTIVE" as const,
      images: [
        { url: "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&q=80&w=400", alt: "Medicube Zero Pore Pad Pack", position: 0 },
      ],
      collections: ["toners", "brand-medicube", "k-beauty"],
    },
    {
      slug: "medicube-deep-vita-c-ampoule",
      title: "Medicube Deep Vita C Ampoule",
      description: "Highly concentrated vitamin C ampoule that visibly fades dark spots, hyperpigmentation, and brightens skin tone.",
      metaTitle: "Medicube Deep Vita C Ampoule (Pure Vitamin C)",
      metaDescription: "Clinical vitamin C ampoule to improve blemishes, skin elasticity, and complexion glow.",
      brandSlug: "medicube",
      price: 720000,
      compareAtPrice: 800000,
      sku: "MEDI-VC-AMP",
      status: "ACTIVE" as const,
      images: [
        { url: "https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&q=80&w=400", alt: "Medicube Vitamin C Ampoule Bottles", position: 0 },
      ],
      collections: ["serums", "brand-medicube", "k-beauty"],
    },
    {
      slug: "beauty-of-joseon-relief-sun-rice-probiotics",
      title: "Beauty of Joseon Relief Sun : Rice + Probiotics SPF50+",
      description: "A lightweight, organic sunscreen that is comfortable on the skin, enriched with 30% rice extract and grain fermented extracts.",
      metaTitle: "Beauty of Joseon Relief Sun SPF50+ Sunscreen",
      metaDescription: "Hydrating chemical sunscreen with rice extract. Leaves no white cast and functions like a light moisturizer.",
      brandSlug: "beauty-of-joseon",
      price: 390000,
      compareAtPrice: 450000,
      sku: "BOJ-RS-SUN",
      status: "ACTIVE" as const,
      images: [
        { url: "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&q=80&w=400", alt: "Beauty of Joseon Sunscreen Tube", position: 0 },
      ],
      collections: ["sunscreen", "brand-beauty-of-joseon", "k-beauty"],
    },
    {
      slug: "beauty-of-joseon-glow-serum-propolis-niacinamide",
      title: "Beauty of Joseon Glow Serum : Propolis + Niacinamide",
      description: "A honey-like serum enriched with 60% Propolis Extract and 2% Niacinamide to calm skin, reduce inflammation, and restore glow.",
      metaTitle: "Beauty of Joseon Glow Serum (Propolis + Niacinamide)",
      metaDescription: "Calming and glowing serum for acne-prone skin, enriched with propolis and niacinamide.",
      brandSlug: "beauty-of-joseon",
      price: 340000,
      compareAtPrice: null,
      sku: "BOJ-GS-SERUM",
      status: "ACTIVE" as const,
      images: [
        { url: "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&q=80&w=400", alt: "Beauty of Joseon Glow Serum Bottle", position: 0 },
      ],
      collections: ["serums", "brand-beauty-of-joseon", "k-beauty"],
    },
    {
      slug: "cosrx-advanced-snail-96-mucin-power-essence",
      title: "COSRX Advanced Snail 96 Mucin Power Essence",
      description: "Lightweight essence that absorbs into the skin fast, giving skin a natural glow from the inside out using 96% snail secretion filtrate.",
      metaTitle: "COSRX Advanced Snail 96 Mucin Power Essence (100ml)",
      metaDescription: "Hydrating and repairing snail mucin essence. Restores skin barrier, hydrates, and fades dark spots.",
      brandSlug: "cosrx",
      price: 420000,
      compareAtPrice: 480000,
      sku: "COSRX-AS-SNAIL",
      status: "ACTIVE" as const,
      images: [
        { url: "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&q=80&w=400", alt: "COSRX Snail Mucin Essence Bottle", position: 0 },
      ],
      collections: ["serums", "brand-cosrx", "k-beauty"],
    },
    {
      slug: "cosrx-low-ph-good-morning-gel-cleanser",
      title: "COSRX Low pH Good Morning Gel Cleanser",
      description: "A gentle gel cleanser formulated with purifying botanical ingredients and mild acids to gently cleanse skin.",
      metaTitle: "COSRX Low pH Good Morning Gel Cleanser (150ml)",
      metaDescription: "Gentle daily cleanser with tea tree oil and BHA. Perfect for oily and sensitive skin.",
      brandSlug: "cosrx",
      price: 290000,
      compareAtPrice: 350000,
      sku: "COSRX-LP-CLEAN",
      status: "ACTIVE" as const,
      images: [
        { url: "https://images.unsplash.com/photo-1617897903246-719242758050?auto=format&fit=crop&q=80&w=400", alt: "COSRX Gel Cleanser Tube", position: 0 },
      ],
      collections: ["cleanser", "brand-cosrx", "k-beauty"],
    },
    {
      slug: "axis-y-dark-spot-correcting-glow-serum",
      title: "Axis-Y Dark Spot Correcting Glow Serum",
      description: "A Niacinamide-based serum that corrects dark spots and improves uneven skin tone, with plant-derived Squalane.",
      metaTitle: "Axis-Y Dark Spot Correcting Glow Serum (50ml)",
      metaDescription: "5% Niacinamide serum to fade hyperpigmentation, acne scars, and dark spots while moisturizing.",
      brandSlug: "axis-y",
      price: 370000,
      compareAtPrice: 420000,
      sku: "AY-DS-SERUM",
      status: "ACTIVE" as const,
      images: [
        { url: "https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&q=80&w=400", alt: "Axis-Y Glow Serum Bottle", position: 0 },
      ],
      collections: ["serums", "brand-axis-y", "k-beauty"],
    },
    {
      slug: "axis-y-complete-no-stress-physical-sunscreen",
      title: "Axis-Y Complete No-Stress Physical Sunscreen",
      description: "A Mugwort-based physical sunscreen that protects skin from UVA and UVB rays while providing soothing hydration.",
      metaTitle: "Axis-Y Complete No-Stress Physical Sunscreen SPF50+",
      metaDescription: "Mineral physical sunscreen with mugwort and squalane. Safe for sensitive skin.",
      brandSlug: "axis-y",
      price: 410000,
      compareAtPrice: null,
      sku: "AY-NS-SUN",
      status: "ACTIVE" as const,
      images: [
        { url: "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&q=80&w=400", alt: "Axis-Y Sunscreen Tube", position: 0 },
      ],
      collections: ["sunscreen", "brand-axis-y", "k-beauty"],
    },
    {
      slug: "the-ordinary-niacinamide-10-zinc-1",
      title: "The Ordinary Niacinamide 10% + Zinc 1%",
      description: "High-strength vitamin and mineral blemish formula with 10% pure niacinamide and 1% zinc PCA.",
      metaTitle: "The Ordinary Niacinamide 10% + Zinc 1% (30ml)",
      metaDescription: "A clinical serum containing Niacinamide and Zinc to regulate sebum production and reduce pores.",
      brandSlug: "the-ordinary",
      price: 250000,
      compareAtPrice: 300000,
      sku: "TO-NZ-SERUM",
      status: "ACTIVE" as const,
      images: [
        { url: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80&w=400", alt: "The Ordinary Niacinamide Bottle", position: 0 },
      ],
      collections: ["serums", "brand-the-ordinary"],
    },
    {
      slug: "the-ordinary-salicylic-acid-2-masque",
      title: "The Ordinary Salicylic Acid 2% Masque",
      description: "Formulated to target lackluster tone and textural irregularities, containing salicylic acid, charcoal, and clays.",
      metaTitle: "The Ordinary Salicylic Acid 2% Masque (50ml)",
      metaDescription: "Clarifying wash-off mask with BHA to exfoliate skin and unclog deep impurities.",
      brandSlug: "the-ordinary",
      price: 320000,
      compareAtPrice: null,
      sku: "TO-SA-MASK",
      status: "ACTIVE" as const,
      images: [
        { url: "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&q=80&w=400", alt: "The Ordinary Masque Squeeze Tube", position: 0 },
      ],
      collections: ["masks", "brand-the-ordinary"],
    },
    {
      slug: "cetaphil-gentle-skin-cleanser",
      title: "Cetaphil Gentle Skin Cleanser",
      description: "Dermatologist-recommended hydrating cleanser, clinically proven to cleanse skin while preserving natural barrier moisture.",
      metaTitle: "Cetaphil Gentle Skin Cleanser (250ml)",
      metaDescription: "Mild, non-irritating facial cleanser designed for dry, sensitive skin types.",
      brandSlug: "cetaphil",
      price: 310000,
      compareAtPrice: 350000,
      sku: "CETA-GS-CLEAN",
      status: "ACTIVE" as const,
      images: [
        { url: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&q=80&w=400", alt: "Cetaphil Gentle Cleanser Bottle", position: 0 },
      ],
      collections: ["cleanser", "brand-cetaphil"],
    },
  ];

  for (const prod of products) {
    // Check brand ID
    const brandId = brandIdMap[prod.brandSlug];
    if (!brandId) {
      throw new Error(`Brand code "${prod.brandSlug}" not found during seed!`);
    }

    const createdProd = await prisma.product.upsert({
      where: { slug: prod.slug },
      update: {
        title: prod.title,
        description: prod.description,
        metaTitle: prod.metaTitle,
        metaDescription: prod.metaDescription,
        price: prod.price,
        compareAtPrice: prod.compareAtPrice,
        sku: prod.sku,
        status: prod.status,
        brandId: brandId,
      },
      create: {
        slug: prod.slug,
        title: prod.title,
        description: prod.description,
        metaTitle: prod.metaTitle,
        metaDescription: prod.metaDescription,
        price: prod.price,
        compareAtPrice: prod.compareAtPrice,
        sku: prod.sku,
        status: prod.status,
        brandId: brandId,
      },
    });

    // Handle images idempotently
    await prisma.productImage.deleteMany({
      where: { productId: createdProd.id },
    });

    await prisma.productImage.createMany({
      data: prod.images.map((img) => ({
        productId: createdProd.id,
        url: img.url,
        alt: img.alt,
        position: img.position,
      })),
    });

    // Handle collection relations idempotently
    await prisma.productCollection.deleteMany({
      where: { productId: createdProd.id },
    });

    const collectionRelations = prod.collections.map((colSlug) => {
      const colId = collectionIdMap[colSlug];
      if (!colId) {
        throw new Error(`Collection code "${colSlug}" not found!`);
      }
      return {
        productId: createdProd.id,
        collectionId: colId,
      };
    });

    await prisma.productCollection.createMany({
      data: collectionRelations,
    });
  }
  console.log(`Seeded ${products.length} Products and their Collection/Image connections`);

  // 5. Seed Banners
  const banners = [
    { id: "banner-1", imageUrl: "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&q=80&w=1200", linkUrl: "/collections/k-beauty", alt: "K-Beauty Collection Banner", position: 0, active: true },
    { id: "banner-2", imageUrl: "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&q=80&w=1200", linkUrl: "/collections/sunscreen", alt: "Essential Sunscreen Protection", position: 1, active: true },
    { id: "banner-3", imageUrl: "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&q=80&w=1200", linkUrl: "/collections/brand-beauty-of-joseon", alt: "Beauty of Joseon Exclusive", position: 2, active: true },
  ];

  for (const b of banners) {
    await prisma.banner.upsert({
      where: { id: b.id },
      update: {
        imageUrl: b.imageUrl,
        linkUrl: b.linkUrl,
        alt: b.alt,
        position: b.position,
        active: b.active,
      },
      create: b,
    });
  }
  console.log("Seeded 3 Banners");

  // 6. Seed Announcements
  const announcements = [
    { id: "announcement-1", text: "Free shipping on orders above Rs. 5000!", position: 0, active: true },
    { id: "announcement-2", text: "Get 10% off on your first purchase with code WELCOME10!", position: 1, active: true },
  ];

  for (const a of announcements) {
    await prisma.announcement.upsert({
      where: { id: a.id },
      update: {
        text: a.text,
        position: a.position,
        active: a.active,
      },
      create: a,
    });
  }
  console.log("Seeded 2 Announcements");

  // 7. Seed CMS Pages
  const pages = [
    {
      slug: "shipping-policy",
      title: "Shipping Policy",
      body: "<p>We deliver across Pakistan. Standard shipping takes 3-5 business days. Free shipping is available for all orders over Rs. 5,000.</p>",
      metaTitle: "Skin Store Shipping Policy",
      metaDescription: "Shipping options, costs, and estimated times for deliveries within Pakistan.",
    },
    {
      slug: "refund-policy",
      title: "Refund & Return Policy",
      body: "<p>Due to the personal nature of beauty products, returns are accepted only for incorrect or damaged shipments within 7 days of delivery.</p>",
      metaTitle: "Skin Store Refund & Return Policy",
      metaDescription: "Information on eligible returns, exchanges, and refund processing timelines.",
    },
    {
      slug: "terms-of-service",
      title: "Terms of Service",
      body: "<p>Welcome to Skin Store. By accessing or purchasing from our platform, you agree to our terms and conditions. All prices listed are in PKRs.</p>",
      metaTitle: "Skin Store Terms of Service",
      metaDescription: "Standard terms and conditions governing the usage of the Skin Store platform.",
    },
    {
      slug: "privacy-policy",
      title: "Privacy Policy",
      body: "<p>Your privacy is important to us. We securely store customer account data and do not share information with unauthorized third parties.</p>",
      metaTitle: "Skin Store Privacy Policy",
      metaDescription: "How we collect, protect, and handle user personal data on Skin Store.",
    },
    {
      slug: "about",
      title: "About Us",
      body: "<p>Skin Store brings authentic skincare, hair care, makeup, K-Beauty and fragrances to Pakistan, sourced directly from brands and authorised distributors.</p><p>We believe good skincare shouldn't be complicated or risky to buy online — every product we list is genuine, and every order is confirmed by phone or SMS before it ships.</p>",
      metaTitle: "About Skin Store",
      metaDescription: "Learn about Skin Store — authentic beauty and skincare, delivered across Pakistan.",
    },
    {
      slug: "contact",
      title: "Contact Us",
      body: "<p>Have a question about an order, a product, or anything else? Reach us using the details below, or send a message and we'll get back to you shortly.</p>",
      metaTitle: "Contact Skin Store",
      metaDescription: "Get in touch with Skin Store by phone, WhatsApp, email or our contact form.",
    },
    {
      slug: "faq",
      title: "Frequently Asked Questions",
      body: "<p>Answers to our most common questions are on the <a href=\"/\">home page</a> — see the FAQ section for authenticity, delivery, returns and payment details.</p>",
      metaTitle: "Skin Store FAQs",
      metaDescription: "Frequently asked questions about authenticity, delivery, returns and payment at Skin Store.",
    },
  ];

  for (const p of pages) {
    await prisma.page.upsert({
      where: { slug: p.slug },
      update: {
        title: p.title,
        body: p.body,
        metaTitle: p.metaTitle,
        metaDescription: p.metaDescription,
      },
      create: p,
    });
  }
  console.log(`Seeded ${pages.length} CMS Pages`);

  console.log("\n==========================================");
  console.log("DATABASE SEED COMPLETED SUCCESSFULLY!");
  console.log("------------------------------------------");
  console.log(`Admin Email:    ${adminEmail}`);
  console.log(`Admin Password: ${adminPlaintextPassword}`);
  console.log("==========================================\n");
}

main()
  .catch((e) => {
    console.error("Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
