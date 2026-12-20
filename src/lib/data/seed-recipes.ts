import { RecipeDocument } from '@/types/recipe.types';
import { generateSlug, generateKeywords } from '@/types';

export const SEED_RECIPES: Array<
  Omit<RecipeDocument, 'id' | 'slug' | 'ingredientNames' | 'searchKeywords' | 'createdAt' | 'authorId'> & {
    customId: string;
    authorId?: string | null;
  }
> = [
  {
    customId: 'resep-rendang-sapi',
    title: 'Authentic Beef Rendang',
    description: 'Nikmati cita rasa kaya rempah dan daging sapi empuk khas Minangkabau yang dimasak perlahan dalam kuah santan gurih pekat beraroma khas.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Rendang_daging_sapi_asli_Padang.JPG/960px-Rendang_daging_sapi_asli_Padang.JPG',
    prepTime: '30 Mins',
    cookTime: '4 Hours',
    difficulty: 'Hard',
    calories: '450 kcal',
    category: 'Main Course',
    region: 'Sumatra',
    spicy: true,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/fEpt5JX7nQc',
    nutrition: { protein: '28g', fat: '32g', carbs: '12g' },
    variations: [
      { title: 'Level Pedas Ekstra', description: 'Tambahkan 10 buah cabai rawit merah pada bumbu halus untuk sensasi pedas khas Padang.' },
      { title: 'Rendang Ayam', description: 'Ganti daging sapi dengan paha ayam, kurangi waktu memasak menjadi 1.5 jam agar daging tetap lembut.' },
      { title: 'Saran Penyajian', description: 'Sangat nikmat disajikan bersama nasi putih hangat dan gulai daun singkong.' }
    ],
    ingredients: [
      { name: 'Daging Sapi (Gandik/Sengkel)', detail: '1 kg, potong dadu', role: 'Protein utama yang menyerap seluruh bumbu rempah saat dimasak perlahan.' },
      { name: 'Santan Kelapa Kental', detail: '1.5 Liter', role: 'Memberikan rasa gurih creamy dan minyak alami khas rendang hitam.' },
      { name: 'Serai', detail: '3 batang, memarkan', role: 'Melepaskan aroma herbal segar yang mengimbangi kekayaan daging.' },
      { name: 'Daun Kunyit', detail: '2 lembar, ikat simpul', role: 'Aroma khas Minang yang tidak tergantikan.' },
      { name: 'Bawang Merah & Putih', detail: '12 butir & 6 siung', role: 'Fondasi bumbu halus aromatik.' },
      { name: 'Cabai Merah Keriting', detail: '150 gram', role: 'Memberikan warna merah alami dan tingkat kepedasan seimbang.' }
    ],
    instructions: [
      { title: 'Haluskan Bumbu', text: 'Haluskan bawang merah, bawang putih, jahe, lengkuas, dan cabai merah dengan sedikit santan hingga benar-benar lembut.' },
      { title: 'Tumis Rempah & Masak Santan', text: 'Masukkan santan ke dalam wajan tebal bersama bumbu halus, serai, daun kunyit, dan daun jeruk. Aduk terus dengan api sedang agar santan tidak pecah.' },
      { title: 'Masukkan Daging & Masak Perlahan', text: 'Setelah santan mulai berminyak, masukkan potongan daging sapi. Kecilkan api ke tingkat minimal. Masak perlahan selama 3-4 jam sambil diaduk sesekali hingga kuah mengering dan berwarna cokelat kehitaman.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-gado-gado',
    title: 'Fresh Gado-Gado Betawi',
    description: 'Salad sayuran segar khas Indonesia berpadu dengan siraman saus kacang legit gurih, tahu tempe goreng renyah, dan kerupuk emping.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/30/Gado-gado_in_Jakarta.JPG/960px-Gado-gado_in_Jakarta.JPG',
    prepTime: '20 Mins',
    cookTime: '10 Mins',
    difficulty: 'Easy',
    calories: '320 kcal',
    category: 'Appetizer',
    region: 'Jawa',
    spicy: false,
    servings: '2 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/5q0Fs62k3qw',
    nutrition: { protein: '14g', fat: '18g', carbs: '26g' },
    variations: [
      { title: 'Versi Vegan', description: 'Gunakan kecap manis dan garam tanpa terasi udang dalam saus kacang.' },
      { title: 'Ekstra Renyah', description: 'Tambahkan kerupuk udang dan emping melinjo sesaat sebelum disantap.' }
    ],
    ingredients: [
      { name: 'Sayuran Rebus (Kangkung, Tauge, Kacang Panjang)', detail: '250 gram', role: 'Sumber serat segar yang direbus setengah matang agar tetap renyah.' },
      { name: 'Tahu & Tempe Goreng', detail: '200 gram, potong dadu', role: 'Protein nabati pelengkap kaya rasa gurih.' },
      { name: 'Kacang Tanah Sangrai', detail: '200 gram, giling halus', role: 'Fondasi bumbu saus kacang legit yang gurih.' },
      { name: 'Gula Merah & Asam Jawa', detail: '50 gram & 1 sdm air asam', role: 'Memberikan rasa manis legit dan asam segar seimbang.' },
      { name: 'Telur Rebus', detail: '2 butir, belah dua', role: 'Topping sumber protein hewani klasik.' }
    ],
    instructions: [
      { title: 'Rebus Sayuran', text: 'Rebus masing-masing jenis sayuran secara terpisah dalam air mendidih selama 1-2 menit. Tiriskan dan rendam di air es agar warnanya tetap hijau cerah.' },
      { title: 'Ulek Saus Kacang', text: 'Ulek cabai, bawang putih, gula merah, dan garam. Masukkan kacang giling, air asam jawa, dan air hangat secukupnya hingga kekentalan pas.' },
      { title: 'Tata dan Sajikan', text: 'Tata sayuran, tahu, tempe, dan potongan telur rebus di piring. Siram dengan kuah kacang melimpah dan taburi bawang goreng serta emping.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-sate-ayam-madura',
    title: 'Sate Ayam Madura Autentik',
    description: 'Tusukan daging ayam empuk juicy yang dipanggang di atas arang, berbalut saus kacang manis gurih khas Madura dan kecap kental manis.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Sate_ayam-1.JPG/960px-Sate_ayam-1.JPG',
    prepTime: '45 Mins',
    cookTime: '15 Mins',
    difficulty: 'Medium',
    calories: '380 kcal',
    category: 'Main Course',
    region: 'Jawa',
    spicy: true,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/TejXE4oIeRg',
    nutrition: { protein: '24g', fat: '16g', carbs: '18g' },
    variations: [
      { title: 'Sate Daging Kambing', description: 'Gunakan potongan paha kambing muda dengan marinasi ketumbar dan kecap manis ekstra.' },
      { title: 'Penyajian Tradisional', description: 'Sajikan dengan lontong hangat dan irisan bawang merah segar.' }
    ],
    ingredients: [
      { name: 'Daging Paha Ayam Fillet', detail: '500 gram, potong dadu', role: 'Bagian paha menjaga tekstur tetap juicy dan tidak kering saat dipanggang.' },
      { name: 'Kecap Manis Kental', detail: '5 sdm', role: 'Karamelisasi manis gurih khas panggangan Nusantara.' },
      { name: 'Bumbu Kacang Halus', detail: '250 gram', role: 'Saus pelapis daging dan celupan utama.' },
      { name: 'Jeruk Limau', detail: '2 buah', role: 'Memberikan semburat aroma citrus segar pada saus kacang.' }
    ],
    instructions: [
      { title: 'Marinasi Ayam', text: 'Campurkan potongan ayam dengan 2 sdm kecap manis, 1 sdm bumbu kacang, dan sedikit minyak. Diamkan selama 30 menit.' },
      { title: 'Tusuk Daging', text: 'Tusukkan 4-5 potong daging ayam ke setiap tusuk sate bambu yang sudah direndam air sebelumnya.' },
      { title: 'Bakar & Balur', text: 'Panggang sate di atas bara api arang. Saat setengah matang, celupkan ke dalam bumbu olesan lalu bakar kembali hingga matang kecokelatan beraroma asap harum.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-sate-lilit-bali',
    title: 'Sate Lilit Ikan Khas Bali',
    description: 'Sate cincang ikan tenggiri yang dibumbui Base Gede Bali berlimpah serai, dililitkan pada batang serai segar lalu dipanggang harum.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/df/Pork_Sate_Lilit_Bali_1.JPG/960px-Pork_Sate_Lilit_Bali_1.JPG',
    prepTime: '30 Mins',
    cookTime: '20 Mins',
    difficulty: 'Medium',
    calories: '290 kcal',
    category: 'Appetizer',
    region: 'Bali',
    spicy: true,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/TA5MJy8HVeU',
    nutrition: { protein: '24g', fat: '12g', carbs: '8g' },
    variations: [
      { title: 'Sate Lilit Ayam', description: 'Bisa diganti daging ayam cincang dengan tambahan sedikit lemak kulit untuk rasa lebih gurih.' }
    ],
    ingredients: [
      { name: 'Daging Ikan Tenggiri Giling', detail: '500 gram', role: 'Tekstur daging kenyal yang mengikat bumbu rempah dengan baik.' },
      { name: 'Kelapa Parut Setengah Tua', detail: '100 gram', role: 'Memberikan tekstur gurih dan kelembutan pada adonan sate.' },
      { name: 'Batang Serai', detail: '12 batang, bersihkan', role: 'Tusukan alami yang melepaskan aroma wangi saat terkena bara panas.' },
      { name: 'Base Gede (Bumbu Bali)', detail: '3 sdm, tumis matang', role: 'Paduan bawang, kunyit, kencur, jahe, lengkuas, dan cabai rawit.' }
    ],
    instructions: [
      { title: 'Uleni Adonan', text: 'Campurkan ikan giling, kelapa parut, santan kental, dan tumisan bumbu Base Gede sampai kalis dan lengket.' },
      { title: 'Lilitkan pada Serai', text: 'Ambil sekepal kecil adonan, tempelkan dan lilitkan rapat di sekeliling ujung batang serai.' },
      { title: 'Panggang', text: 'Panggang di atas grill pan atau bara arang sambil dibalik-balik hingga matang merata dan berwarna keemasan.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-papeda-ikan-kuah-kuning',
    title: 'Papeda & Ikan Kuah Kuning Papua',
    description: 'Bubur sagu kenyal lembut khas Papua dan Maluku yang dinikmati bersama kuah ikan kakap kuning asam segar beraroma daun kemangi.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/68/Papeda%2C_Kuah_Kuning%2C_Ikan_Tude_Bakar_1.jpg/960px-Papeda%2C_Kuah_Kuning%2C_Ikan_Tude_Bakar_1.jpg',
    prepTime: '15 Mins',
    cookTime: '25 Mins',
    difficulty: 'Medium',
    calories: '320 kcal',
    category: 'Main Course',
    region: 'Papua',
    spicy: true,
    servings: '2 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/3Oh8-vJjw4c',
    nutrition: { protein: '20g', fat: '6g', carbs: '45g' },
    variations: [
      { title: 'Ikan Tongkol atau Baronang', description: 'Dapat menggunakan jenis ikan laut segar lainnya yang berdaging padat.' }
    ],
    ingredients: [
      { name: 'Tepung Sagu Asli', detail: '250 gram', role: 'Bahan dasar utama penghasil tekstur kenyal transparan khas Papeda.' },
      { name: 'Ikan Kakap Merah / Tongkol', detail: '500 gram, bersihkan', role: 'Daging ikan laut gurih segar tanpa bau amis.' },
      { name: 'Kunyit & Jahe', detail: '3 cm & 2 cm, bakar haluskan', role: 'Memberikan warna kuning cerah dan kehangatan kuah.' },
      { name: 'Jeruk Nipis & Daun Kemangi', detail: '2 buah & 1 ikat', role: 'Sentuhan rasa asam menyegarkan dan aroma herbal khas.' }
    ],
    instructions: [
      { title: 'Buat Kuah Kuning', text: 'Tumis bumbu kuning hingga harum, masukkan air secukupnya. Masukkan potongan ikan, masak dengan api sedang sampai matang. Beri air jeruk nipis dan daun kemangi sesaat sebelum api dimatikan.' },
      { title: 'Buat Papeda', text: 'Larutkan tepung sagu dengan sedikit air dingin. Siramkan air panas mendidih secara perlahan sambil terus diaduk cepat hingga adonan berubah bening dan kental.' },
      { title: 'Penyajian Tradisional', text: 'Gulung papeda menggunakan sumpit bambu (gata-gata), pindahkan ke mangkuk, dan siram dengan kuah kuning beserta ikan hangat.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-sop-konro-makassar',
    title: 'Sop Konro Asli Makassar',
    description: 'Sup iga sapi berdaging tebal khas Sulawesi Selatan dengan kuah hitam pekat bumbu kluwek yang kaya rempah pala dan cengkeh.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Sop_Konro.JPG/960px-Sop_Konro.JPG',
    prepTime: '40 Mins',
    cookTime: '3 Hours',
    difficulty: 'Hard',
    calories: '550 kcal',
    category: 'Main Course',
    region: 'Sulawesi',
    spicy: true,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/CkBZYun1S_Y',
    nutrition: { protein: '35g', fat: '38g', carbs: '15g' },
    variations: [
      { title: 'Konro Bakar', description: 'Angkat iga yang sudah empuk direbus, balur dengan bumbu kacang kecap lalu bakar di atas bara api.' }
    ],
    ingredients: [
      { name: 'Iga Sapi Segar', detail: '1 kg, potong ruas', role: 'Daging iga bertulang gurih yang empuk lembut setelah perebusan lama.' },
      { name: 'Buah Kluwek Matang', detail: '5 butir, ambil isinya', role: 'Menghasilkan kuah berwarna gelap dan aroma gurih nutty yang khas.' },
      { name: 'Ketumbar & Jintan Sangrai', detail: '1 sdm & 1/2 sdt', role: 'Fondasi rempah hangat khas Makassar.' },
      { name: 'Kayu Manis & Cengkeh', detail: '3 cm & 4 butir', role: 'Memberikan wangi rempah aromatik manis.' }
    ],
    instructions: [
      { title: 'Rebus Iga', text: 'Rebus iga sapi dalam air mendidih selama 15 menit, buang air kotoran pertama. Rebus kembali dengan air baru sampai setengah empuk.' },
      { title: 'Tumis Bumbu Kluwek', text: 'Haluskan isi kluwek bersama bawang, cabai, ketumbar, dan jintan. Tumis bersama kayu manis dan cengkeh hingga matang tanak.' },
      { title: 'Satukan & Ungkep', text: 'Tuang bumbu tumis ke dalam panci rebusan iga. Bumbui garam, gula, dan kaldu sapi. Masak dengan api kecil hingga daging iga benar-benar empuk lepas dari tulang.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-soto-banjar',
    title: 'Soto Banjar Kuah Susu Gurih',
    description: 'Soto ayam khas Kalimantan Selatan berkuah gurih beraroma kapulaga, cengkeh, dan kayu manis, berpadu dengan kelezatan susu evaporasi.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Soto_Banjar_ketupat.jpg/960px-Soto_Banjar_ketupat.jpg',
    prepTime: '30 Mins',
    cookTime: '1 Hour',
    difficulty: 'Medium',
    calories: '340 kcal',
    category: 'Main Course',
    region: 'Kalimantan',
    spicy: false,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/A8O2UdrYtP8',
    nutrition: { protein: '22g', fat: '14g', carbs: '30g' },
    variations: [
      { title: 'Perkedel Singkong', description: 'Sajikan dengan perkedel singkong goreng renyah sebagai pengganti perkedel kentang.' }
    ],
    ingredients: [
      { name: 'Ayam Kampung Utuh', detail: '1 ekor, potong 4', role: 'Kaldu ayam kampung menghasilkan rasa kuah yang lebih gurih alami.' },
      { name: 'Kapulaga, Cengkeh, Kayu Manis', detail: '3 btr, 4 btr, 4 cm', role: 'Aroma rempah manis khas Timur Tengah yang membedakan Soto Banjar.' },
      { name: 'Susu Evaporasi', detail: '100 ml', role: 'Memberikan sentuhan kuah sedikit keruh gurih tanpa rasa enek santan.' },
      { name: 'Soun & Telur Bebek Rebus', detail: '100 gram & 2 butir', role: 'Isian mangkuk yang lembut mengenyangkan.' }
    ],
    instructions: [
      { title: 'Rebus Kaldu Ayam', text: 'Rebus ayam kampung bersama rempah utuh (cengkeh, kapulaga, kayu manis) hingga ayam empuk. Angkat ayam, tiriskan, dan suwir-suwir.' },
      { title: 'Tumis Bumbu Halus', text: 'Tumis bumbu halus bawang merah, putih, dan pala hingga harum. Masukkan ke dalam kuah kaldu yang mendidih.' },
      { title: 'Penyempurnaan Kuah', text: 'Tuang susu evaporasi ke dalam kuah, aduk rata. Koreksi rasa dengan garam dan merica putih.' },
      { title: 'Penyajian', text: 'Tata ketupat/lontong, soun, suwiran ayam, perkedel kentang, dan irisan telur bebek di mangkuk. Siram kuah mendidih dan beri perasan jeruk limau.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-mie-aceh-special',
    title: 'Mie Aceh Kuah Kari Spesial',
    description: 'Mi kuning tebal dengan potongan daging sapi dan udang dalam siraman kuah kari kental rempah pedas khas Serambi Mekkah.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/Mie_Aceh_with_beef.jpg/960px-Mie_Aceh_with_beef.jpg',
    prepTime: '25 Mins',
    cookTime: '15 Mins',
    difficulty: 'Medium',
    calories: '480 kcal',
    category: 'Main Course',
    region: 'Sumatra',
    spicy: true,
    servings: '2 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/OGtn3u23Yjw',
    nutrition: { protein: '26g', fat: '22g', carbs: '48g' },
    variations: [
      { title: 'Mie Aceh Goreng Kering', description: 'Kurangi kaldu dan masak hingga bumbu kari terserap pekat ke dalam helai mie.' },
      { title: 'Seafood Komplit', description: 'Gunakan kombinasi udang windu segar, cumi, dan kepiting soka.' }
    ],
    ingredients: [
      { name: 'Mie Kuning Basah Tebal (Mie Hokkien)', detail: '400 gram', role: 'Helai mi kenyal dan tebal yang kokoh menahan kuah kari berat.' },
      { name: 'Daging Sapi / Udang', detail: '200 gram, iris tipis', role: 'Protein gurih pelengkap kelezatan mie.' },
      { name: 'Bumbu Kari Aceh (Jintan, Adas, Bunga Lawang, Cabai Kering)', detail: '3 sdm', role: 'Rempah bumbu kari khas yang hangat pedas menggigit.' },
      { name: 'Tauge Segar & Daun Bawang', detail: '100 gram', role: 'Memberikan kerenyahan tekstur di setiap suapan.' }
    ],
    instructions: [
      { title: 'Tumis Bumbu Rempah', text: 'Tumis irisan bawang merah dan bumbu kari Aceh halus hingga harum dan berminyak.' },
      { title: 'Masak Daging & Sayur', text: 'Masukkan irisan daging sapi dan udang, aduk hingga berubah warna. Tuang kaldu sapi secukupnya.' },
      { title: 'Masukkan Mie', text: 'Masukkan mie kuning, tauge, kecap manis, dan sedikit cuka. Masak dengan api besar hingga bumbu meresap dan kuah mengental.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-es-cendol-dawet',
    title: 'Es Cendol Dawet Gula Aren',
    description: 'Minuman penutup manis segar berisikan butiran cendol pandan kenyal, santan kelapa gurih creamy, dan lelehan sirup gula aren murni.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f8/Jakarta_street-side_Es_Cendol_4.jpg/960px-Jakarta_street-side_Es_Cendol_4.jpg',
    prepTime: '15 Mins',
    cookTime: '10 Mins',
    difficulty: 'Easy',
    calories: '210 kcal',
    category: 'Dessert',
    region: 'Jawa',
    spicy: false,
    servings: '2 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/pR4W0nRrbCQ',
    nutrition: { protein: '2g', fat: '12g', carbs: '35g' },
    variations: [
      { title: 'Topping Nangka', description: 'Tambahkan irisan buah nangka matang manis untuk aroma wangi tropis yang khas.' }
    ],
    ingredients: [
      { name: 'Tepung Beras & Ekstrak Suji Pandan', detail: '100 gram & 50 ml', role: 'Pewarna hijau alami dan aroma pandan wangi pada butiran cendol.' },
      { name: 'Gula Aren Asli', detail: '150 gram, lelehkan', role: 'Karamel manis gurih dengan aroma asap khas gula kelapa aren.' },
      { name: 'Santan Kelapa Matang', detail: '400 ml, rebus dengan pandan', role: 'Kuah gurih kaya yang menyeimbangkan rasa manis aren.' },
      { name: 'Es Serut', detail: 'Secukupnya', role: 'Menyegarkan dahaga di hari terik.' }
    ],
    instructions: [
      { title: 'Buat Cendol', text: 'Masak tepung beras, tepung hunkwe, dan air pandan hingga meletup-letup kental. Cetak di atas baskom berisi air es.' },
      { title: 'Rebus Kinca Gula Aren', text: 'Didihkan gula aren cincang dengan air dan daun pandan hingga larut mengental. Dinginkan.' },
      { title: 'Sajikan', text: 'Tuang sirup gula aren ke dasar gelas saji, beri butiran cendol, es serut, dan siram santan di atasnya.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-es-teh-tarik',
    title: 'Es Teh Tarik Melayu Busabusa',
    description: 'Minuman teh susu klasik yang ditarik berulang kali hingga menghasilkan lapisan busa lembut kental dengan cita rasa manis creamy.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/26/Teh_Tarik.jpg/960px-Teh_Tarik.jpg',
    prepTime: '5 Mins',
    cookTime: '5 Mins',
    difficulty: 'Easy',
    calories: '150 kcal',
    category: 'Drink',
    region: 'Sumatra',
    spicy: false,
    servings: '1 Serving',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/tc4YTmxQvE0',
    nutrition: { protein: '3g', fat: '5g', carbs: '22g' },
    variations: [
      { title: 'Hangat atau Dingin', description: 'Dapat dinikmati hangat saat cuaca dingin atau dengan es batu saat terik.' }
    ],
    ingredients: [
      { name: 'Teh Hitam Pekat', detail: '2 kantung / 2 sdm', role: 'Rasa teh sepet pekat yang menembus rasa manis susu.' },
      { name: 'Susu Kental Manis', detail: '3 sdm', role: 'Pemberi rasa manis dan tekstur kental.' },
      { name: 'Susu Evaporasi', detail: '2 sdm', role: 'Menambah kelembutan rasa creamy tanpa terlalu manis.' }
    ],
    instructions: [
      { title: 'Seduh Teh', text: 'Seduh teh hitam dalam 150ml air mendidih hingga benar-benar pekat dan wangi.' },
      { title: 'Campurkan Susu', text: 'Campurkan seduhan teh dengan kental manis dan susu evaporasi. Aduk rata.' },
      { title: 'Tarik Teh', text: 'Tuang teh bergantian antara dua cangkir dari ketinggian beberapa kali hingga busa tebal terbentuk. Sajikan dingin dengan es batu.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-nasi-goreng-kampung',
    title: 'Nasi Goreng Kampung',
    description: 'Nasi goreng tradisional desa dengan bumbu ulek terasi bakar, bawang merah, cabai rawit pedas, dan aroma smokey wajan wangi.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Nasi_Goreng_Kampung_%2811967588375%29.jpg/960px-Nasi_Goreng_Kampung_%2811967588375%29.jpg',
    prepTime: '10 Mins',
    cookTime: '10 Mins',
    difficulty: 'Easy',
    calories: '410 kcal',
    category: 'Main Course',
    region: 'Jawa',
    spicy: true,
    servings: '2 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/q9X1-i4h8kw',
    nutrition: { protein: '12g', fat: '18g', carbs: '52g' },
    variations: [
      { title: 'Topping Teri Medan', description: 'Goreng renyah teri medan dan taburkan di atas nasi goreng panas.' }
    ],
    ingredients: [
      { name: 'Nasi Putih Dingin (Sisa Kemarin)', detail: '2 piring', role: 'Tekstur nasi kering agar butiran terpisah sempurna dan tidak lembek.' },
      { name: 'Bawang Merah & Putih', detail: '5 butir & 3 siung', role: 'Bumbu ulek dasar.' },
      { name: 'Cabai Rawit Merah', detail: '5 buah', role: 'Sensasi pedas menggugah selera.' },
      { name: 'Terasi Bakar', detail: '1/2 sdt', role: 'Kunci aroma umami gurih tradisional.' },
      { name: 'Telur Ayam', detail: '2 butir', role: 'Diacak di wajan atau digoreng ceplok setengah matang.' }
    ],
    instructions: [
      { title: 'Tumis Bumbu Ulek', text: 'Panaskan minyak, tumis bumbu ulek bawang merah, putih, cabai, dan terasi hingga harum tanak.' },
      { title: 'Orak-Arik Telur', text: 'Sisihkan bumbu di tepi wajan, ceplok telur dan orak-arik hingga berbutir matang.' },
      { title: 'Goreng Nasi', text: 'Masukkan nasi dingin. Bumbui garam, merica, dan sedikit kecap asin. Aduk cepat dengan api besar hingga aroma smoky terbentuk.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-ayam-betutu-bali',
    title: 'Ayam Betutu Khas Gilimanuk',
    description: 'Ayam kampung utuh yang dimarinasi bumbu base genep lengkap, dibungkus daun pisang dan dipanggang pelan hingga dagingnya empuk terlepas dari tulang.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/Ayam_Betutu.jpg/960px-Ayam_Betutu.jpg',
    prepTime: '30 Mins',
    cookTime: '2 Hours',
    difficulty: 'Hard',
    calories: '490 kcal',
    category: 'Main Course',
    region: 'Bali',
    spicy: true,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/8L2FdhuVbQM',
    nutrition: { protein: '34g', fat: '28g', carbs: '10g' },
    variations: [
      { title: 'Bebek Betutu', description: 'Gunakan bebek muda dengan waktu ungkep 3 jam agar bau amis hilang dan daging sangat empuk.' }
    ],
    ingredients: [
      { name: 'Ayam Kampung Utuh', detail: '1 ekor, bersihkan', role: 'Daging ayam kaya kaldu yang lezat dimasak bumbu rempah melimpah.' },
      { name: 'Base Genep (Bawang, Kunyit, Kencur, Jahe, Lengkuas, Terasi, Kemiri)', detail: '150 gram bumbu ulek kasar', role: 'Rempah Bali super aromatik.' },
      { name: 'Daun Singkong Rebus', detail: '100 gram', role: 'Dimasukkan ke dalam rongga perut ayam untuk menyerap sari kaldu.' },
      { name: 'Minyak Kelapa Asli', detail: '3 sdm', role: 'Aroma wangi minyak tandusan Bali.' }
    ],
    instructions: [
      { title: 'Tumis Bumbu Base Genep', text: 'Tumis bumbu rempah rajang bersama minyak kelapa sampai harum matang.' },
      { title: 'Balur & Isi Ayam', text: 'Lumuri bumbu ke seluruh permukaan dan sela-sela kulit ayam. Masukkan daun singkong ke dalam rongga perut.' },
      { title: 'Bungkus & Kukus Panggang', text: 'Bungkus rapat dengan daun pisang dan aluminium foil. Kukus selama 1.5 jam, lalu panggang dalam oven atau arang selama 30 menit hingga harum.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-soto-ayam-lamongan',
    title: 'Soto Ayam Lamongan Tabur Koya',
    description: 'Soto ayam kuning gurih khas Jawa Timur dengan suwiran ayam renyah, soun, tauge, dan taburan bubuk koya gurih melimpah.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a3/Soto_Lamongan.jpg/960px-Soto_Lamongan.jpg',
    prepTime: '25 Mins',
    cookTime: '45 Mins',
    difficulty: 'Medium',
    calories: '310 kcal',
    category: 'Main Course',
    region: 'Jawa',
    spicy: false,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/ljKgmrjmqk4',
    nutrition: { protein: '22g', fat: '14g', carbs: '28g' },
    variations: [
      { title: 'Koya Udang Spesial', description: 'Campurkan kerupuk udang goreng kualitas super dengan bawang putih goreng lalu haluskan.' }
    ],
    ingredients: [
      { name: 'Daging Dada & Paha Ayam', detail: '500 gram', role: 'Direbus menghasilkan kaldu bening gurih lalu digoreng dan disuwir.' },
      { name: 'Kunyit Bakar & Bawang', detail: '4 cm kunyit, 6 bawang merah, 4 putih', role: 'Memberi warna kuah kuning keemasan yang menggoda.' },
      { name: 'Bubuk Koya Gurih', detail: '50 gram (Kerupuk udang + bawang putih goreng)', role: 'Kunci kekentalan dan kegurihan khas Soto Lamongan.' },
      { name: 'Soun & Kol Iris', detail: '100 gram', role: 'Isian mangkuk soto yang menyegarkan.' }
    ],
    instructions: [
      { title: 'Rebus Ayam', text: 'Rebus ayam bersama daun jeruk, serai, dan daun salam hingga matang. Tiriskan ayam, goreng sebentar, lalu suwir.' },
      { title: 'Masak Kuah Kuning', text: 'Tumis bumbu halus kunyit hingga harum matang. Masukkan ke dalam air kaldu rebusan ayam. Bumbui garam, gula, dan merica.' },
      { title: 'Penyajian Lengkap', text: 'Tata soun, kol iris, suwiran ayam, dan irisan seledri di mangkuk. Siram kuah kuning mendidih, lalu taburkan bubuk koya melimpah.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-pempek-palembang',
    title: 'Pempek Palembang & Cuko Kental',
    description: 'Pempek kapal selam dan lenjer renyah berbahan ikan tenggiri segar disajikan dengan cuko pedas manis asam kental khas Palembang.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ca/Pempek_Kuah_Cuko.jpg/960px-Pempek_Kuah_Cuko.jpg',
    prepTime: '40 Mins',
    cookTime: '30 Mins',
    difficulty: 'Hard',
    calories: '380 kcal',
    category: 'Appetizer',
    region: 'Sumatra',
    spicy: true,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/P1v2Tbza8_A',
    nutrition: { protein: '18g', fat: '10g', carbs: '54g' },
    variations: [
      { title: 'Pempek Kulit Crispy', description: 'Gunakan campuran kulit ikan tenggiri giling dan daun bawang untuk pempek renyah gurih.' }
    ],
    ingredients: [
      { name: 'Daging Ikan Tenggiri Segar Giling', detail: '500 gram dingin', role: 'Menentukan kekenyalan dan rasa manis ikan asli pempek.' },
      { name: 'Tepung Tapioka / Sagu Tani', detail: '400 gram', role: 'Pengikat adonan agar kenyal pas dan tidak alot.' },
      { name: 'Gula Batok Hitam Linggau', detail: '250 gram', role: 'Kunci kuah cuko hitam pekat, wangi legit tanpa rasa getir.' },
      { name: 'Cabai Rawit Hijau & Bawang Putih', detail: '50 gram & 8 siung', role: 'Pedas menyengat dan aroma khas cuko.' },
      { name: 'Asam Jawa & Cuka Makan', detail: '2 sdm', role: 'Memberi rasa asam segar seimbang.' }
    ],
    instructions: [
      { title: 'Uleni Adonan Pempek', text: 'Campurkan ikan giling dengan air es dingin dan garam hingga kental kenyal. Masukkan tepung sagu sedikit demi sedikit dengan gerakan memotong perlahan agar tidak alot.' },
      { title: 'Bentuk & Rebus', text: 'Bentuk adonan menjadi lonjong (lenjer) atau isi telur utuh (kapal selam). Rebus dalam air mendidih hingga mengapung matang.' },
      { title: 'Buat Cuko', text: 'Didihkan air bersama gula batok dan asam jawa. Masukkan ulekan halus bawang putih dan cabai rawit. Masak hingga mendidih dan menyusut kental, saring.' },
      { title: 'Goreng & Sajikan', text: 'Goreng pempek hingga kulitnya keemasan renyah. Potong-potong dan siram dengan cuko kental beserta potongan timun segar.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-bakso-sapi-klasik',
    title: 'Bakso Sapi Kuah Sumsum Klasik',
    description: 'Butiran bakso sapi kenyal gurih alami tanpa pengawet yang disajikan dalam kuah kaldu tulang sumsum gurih panas dengan mi dan caisim.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e6/Bakso_Daging_Sapi_2.jpg/960px-Bakso_Daging_Sapi_2.jpg',
    prepTime: '30 Mins',
    cookTime: '1 Hour',
    difficulty: 'Medium',
    calories: '420 kcal',
    category: 'Main Course',
    region: 'Jawa',
    spicy: false,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/gqcRtvIFArA',
    nutrition: { protein: '28g', fat: '20g', carbs: '32g' },
    variations: [
      { title: 'Bakso Urat Granat', description: 'Campurkan cincangan urat sapi dan potongan cabai rawit merah di dalam bulatan bakso.' }
    ],
    ingredients: [
      { name: 'Daging Sapi Segar Bagian Paha', detail: '500 gram, potong dingin', role: 'Daging sapi segar menghasilkan kekenyalan alami bakso.' },
      { name: 'Es Batu Hancur', detail: '150 gram', role: 'Menjaga suhu adonan tetap dingin saat digiling agar protein tidak rusak.' },
      { name: 'Tepung Tapioka', detail: '100 gram', role: 'Pengenyal adonan bakso.' },
      { name: 'Tulang Sumsum Sapi', detail: '500 gram (untuk kuah)', role: 'Menghasilkan kaldu gurih pekat berlemak nikmat.' }
    ],
    instructions: [
      { title: 'Giling Halus Daging', text: 'Giling daging sapi bersama es batu, bawang putih goreng, garam, dan merica dalam food processor hingga halus lengket.' },
      { title: 'Bentuk Bulatan Bakso', text: 'Remas adonan di tangan hingga keluar bulatan di antara ibu jari dan telunjuk. Sendokkan ke dalam air panas (bukan mendidih pergolakan) hingga mengapung.' },
      { title: 'Rebus Kuah Kaldu', text: 'Rebus tulang sumsum sapi dengan bawang putih geprek, daun bawang, dan lada hingga keluar kaldu gurihnya. Sajikan bakso dengan kuah panas.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-martabak-manis',
    title: 'Martabak Manis Bangka Bersarang',
    description: 'Kue martabak tebal dengan pori-pori bersarang sempurna, olesan mentega Wijsman melimpah, parutan keju cheddar, dan cokelat meses lezat.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9a/MartabakManis.JPG/960px-MartabakManis.JPG',
    prepTime: '20 Mins',
    cookTime: '15 Mins',
    difficulty: 'Medium',
    calories: '490 kcal',
    category: 'Dessert',
    region: 'Jawa',
    spicy: false,
    servings: '6 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/d7pvZvDfszE',
    nutrition: { protein: '8g', fat: '22g', carbs: '64g' },
    variations: [
      { title: 'Martabak Pandan Jagung Keju', description: 'Tambahkan pasta pandan asli ke dalam adonan dan topping pipilan jagung manis susu.' }
    ],
    ingredients: [
      { name: 'Tepung Terigu Protein Sedang', detail: '250 gram', role: 'Menghasilkan struktur kue martabak yang empuk bersarang.' },
      { name: 'Ragi Instan & Baking Soda', detail: '1/2 sdt & 1/2 sdt', role: 'Agen pengembang untuk membentuk pori-pori sarang lebah.' },
      { name: 'Gula Pasir & Telur Ayam', detail: '3 sdm & 1 butir', role: 'Memberi rasa manis dan tekstur lembut.' },
      { name: 'Mentega Wijsman & Keju Cheddar', detail: 'Secukupnya', role: 'Topping klasik wangi gurih mewah.' }
    ],
    instructions: [
      { title: 'Kocok & Diamkan Adonan', text: 'Kocok terigu, gula, ragi, telur, dan air hingga berbuih licin. Tutup dan diamkan selama 1 jam agar ragi bekerja.' },
      { title: 'Panggang di Wajan Tebal', text: 'Larutkan baking soda dengan sedikit air, aduk ke adonan. Tuang ke wajan tebal panas beralas api kecil. Taburi gula saat sarang mulai terbuka, tutup hingga matang.' },
      { title: 'Oles Mentega & Beri Topping', text: 'Angkat martabak, olesi mentega selagi panas. Beri parutan keju, meses, dan susu kental manis. Lipat dan potong potong.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-ayam-goreng-lengkuas',
    title: 'Ayam Goreng Lengkuas Serundeng Gurih',
    description: 'Ayam ungkep rempah kuning yang digoreng garing keemasan dengan taburan serundeng lengkuas parut renyah yang melimpah ruah.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Ayam_goreng_in_Jakarta.JPG/960px-Ayam_goreng_in_Jakarta.JPG',
    prepTime: '20 Mins',
    cookTime: '40 Mins',
    difficulty: 'Easy',
    calories: '380 kcal',
    category: 'Main Course',
    region: 'Jawa',
    spicy: false,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/QinXnt857XE',
    nutrition: { protein: '28g', fat: '24g', carbs: '12g' },
    variations: [
      { title: 'Sambal Terasi Lalap', description: 'Sajikan dengan lalapan daun kemangi, ketimun, dan sambal terasi dadak pedas.' }
    ],
    ingredients: [
      { name: 'Daging Ayam Bagian Paha/Dada', detail: '1 kg, potong 8 bagian', role: 'Protein utama empuk berbalut rempah.' },
      { name: 'Lengkuas Muda Parut Halus', detail: '200 gram', role: 'Kunci taburan serundeng garing renyah keemasan.' },
      { name: 'Kunyit, Jahe, Bawang Merah, Putih', detail: 'Bumbu ulek halus', role: 'Bumbu ungkep wangi gurih meresap.' },
      { name: 'Serai & Daun Salam', detail: '2 batang & 4 lembar', role: 'Aromatik rempah segar saat proses ungkep.' }
    ],
    instructions: [
      { title: 'Ungkep Ayam', text: 'Campurkan ayam, parutan lengkuas, bumbu halus, daun salam, serai, dan sedikit air. Masak dengan api sedang hingga air menyusut dan ayam matang empuk.' },
      { title: 'Goreng Ayam', text: 'Pisahkan ayam dari ampas lengkuas. Goreng ayam dalam minyak panas hingga berwarna cokelat keemasan, angkat.' },
      { title: 'Goreng Serundeng Lengkuas', text: 'Goreng ampas parutan lengkuas hingga renyah keemasan. Tiriskan dan taburkan di atas ayam goreng hangat.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-es-teler-klasik',
    title: 'Es Teler Sultan Buah Komplit',
    description: 'Minuman es campur legendaris berisikan serutan alpukat mentega creamy, kelapa muda segar, irisan nangka wangi dalam kuah santan susu legit.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/48/Es_Teller_77.jpg/960px-Es_Teller_77.jpg',
    prepTime: '15 Mins',
    cookTime: '0 Mins',
    difficulty: 'Easy',
    calories: '260 kcal',
    category: 'Dessert',
    region: 'Jawa',
    spicy: false,
    servings: '2 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/TN3mXkp1Tl8',
    nutrition: { protein: '3g', fat: '12g', carbs: '38g' },
    variations: [
      { title: 'Es Teler Durian', description: 'Tambahkan 1-2 butir daging durian montong manis legit di atas es teler.' }
    ],
    ingredients: [
      { name: 'Alpukat Mentega Matang', detail: '1 buah, keruk dagingnya', role: 'Sensasi rasa creamy alami yang lumer di lidah.' },
      { name: 'Kelapa Muda Keruk', detail: '1 butir beserta sedikit airnya', role: 'Kesegaran alami air kelapa muda.' },
      { name: 'Buah Nangka Masak', detail: '5 butir, buang biji iris memanjang', role: 'Wangi harum manis buah tropis Indonesia.' },
      { name: 'Susu Kental Manis & Sirup Gula', detail: 'Secukupnya', role: 'Pemanis creamy pengikat seluruh komponen buah.' }
    ],
    instructions: [
      { title: 'Tata Buah-Buahan', text: 'Susun kerukan alpukat, kelapa muda, dan irisan nangka ke dalam mangkuk saji.' },
      { title: 'Beri Es Serut', text: 'Beri es batu serut secukupnya hingga menggunung menutupi buah.' },
      { title: 'Siram Kuah Manis', text: 'Tuangkan susu kental manis dan sirup gula secara merata. Sajikan dingin segera.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-sambal-goreng-kentang-ati',
    title: 'Sambal Goreng Kentang Ati Sapi',
    description: 'Potongan dadu kentang goreng dan hati sapi empuk berbalut kuah sambal balado santan kental yang gurih pedas manis khas hajatan Jawa.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Sambal_Goreng_Kentang_Kering.jpg/960px-Sambal_Goreng_Kentang_Kering.jpg',
    prepTime: '25 Mins',
    cookTime: '25 Mins',
    difficulty: 'Medium',
    calories: '290 kcal',
    category: 'Appetizer',
    region: 'Jawa',
    spicy: true,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/RNkzq46a-iY',
    nutrition: { protein: '16g', fat: '18g', carbs: '20g' },
    variations: [
      { title: 'Tambah Petai Wangi', description: 'Masukkan potongan petai segar saat kuah sambal mulai mengering.' }
    ],
    ingredients: [
      { name: 'Kentang Segar', detail: '500 gram, potong dadu kecil', role: 'Digoreng garing setengah matang agar bentuknya kokoh.' },
      { name: 'Hati Sapi Segar', detail: '250 gram, rebus dan potong dadu', role: 'Sumber zat besi kaya rasa gurih.' },
      { name: 'Cabai Merah Keriting & Besar', detail: '12 buah, haluskan', role: 'Warna merah pekat dan rasa pedas mantap.' },
      { name: 'Santan Kental Kelapa', detail: '100 ml', role: 'Rasa gurih mengikat bumbu sambal.' }
    ],
    instructions: [
      { title: 'Goreng Bahan Utama', text: 'Goreng kentang dadu hingga berkulit keemasan, tiriskan. Rebus hati sapi dengan jahe, potong dadu, lalu goreng sebentar.' },
      { title: 'Tumis Bumbu Sambal', text: 'Tumis bumbu halus cabai, bawang merah, bawang putih, lengkuas, dan daun salam hingga berminyak wangi.' },
      { title: 'Masak dengan Santan', text: 'Tuang santan, beri garam dan gula merah. Masukkan hati sapi dan kentang goreng. Aduk perlahan hingga kuah mengering dan meresap rata.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-ayam-taliwang-lombok',
    title: 'Ayam Taliwang Bakar Khas Lombok',
    description: 'Ayam bakar khas pulau Lombok dengan olesan bumbu cabai rawit pedas menyengat, terasi bakar harum, dan aroma smoky khas panggangan arang.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4c/Ayam_bakar_khas_Taliwang_2.JPG/960px-Ayam_bakar_khas_Taliwang_2.JPG',
    prepTime: '25 Mins',
    cookTime: '40 Mins',
    difficulty: 'Medium',
    calories: '410 kcal',
    category: 'Main Course',
    region: 'Bali',
    spicy: true,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/Iw_KY_HiQWo',
    nutrition: { protein: '32g', fat: '22g', carbs: '8g' },
    variations: [
      { title: 'Taliwang Goreng', description: 'Setelah diungkep dengan bumbu, ayam digoreng dalam minyak panas melimpah.' }
    ],
    ingredients: [
      { name: 'Ayam Kampung Muda', detail: '1 ekor, belah dada tidak putus (bekakak)', role: 'Ayam muda memiliki daging super lembut yang cepat menyerap bumbu.' },
      { name: 'Cabai Rawit & Merah Keriting', detail: '15 buah & 8 buah', role: 'Tingkat kepedasan khas Lombok yang nendang.' },
      { name: 'Terasi Bakar Khas Lombok', detail: '1 sdt', role: 'Aroma udang fermentasi autentik yang harum kuat.' },
      { name: 'Jeruk Limau', detail: '2 buah', role: 'Perasan asam segar di akhir pemanggangan.' }
    ],
    instructions: [
      { title: 'Ungkep Bumbu Taliwang', text: 'Tumis bumbu halus cabai, bawang, kencur, dan terasi hingga harum. Masukkan ayam dan sedikit air, masak sampai ayam empuk dan bumbu menyusut.' },
      { title: 'Panggang di Atas Arang', text: 'Bakar ayam di atas bara arang sambil terus dibaluri sisa bumbu tumisan taliwang hingga kedua sisinya agak gosong harum.' },
      { title: 'Sajikan dengan Sambal Beberuk', text: 'Beri perasan air jeruk limau di atas ayam bakar panas. Nikmati bersama plecing kangkung atau sambal beberuk terong.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-nasi-liwet-solo',
    title: 'Nasi Liwet Solo Gurih',
    description: 'Nasi gurih santan khas Solo disajikan dengan ayam suwir, areh kental, telur pindang, dan sambal goreng labu siam di atas daun pisang.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fc/Nasi_Liwet_Solo.jpg/960px-Nasi_Liwet_Solo.jpg',
    prepTime: '20 Mins',
    cookTime: '45 Mins',
    difficulty: 'Medium',
    calories: '480 kcal',
    category: 'Main Course',
    region: 'Jawa',
    spicy: false,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/3z3HLt_W3T0',
    nutrition: { protein: '18g', fat: '20g', carbs: '55g' },
    variations: [
      { title: 'Versi Magic Com', description: 'Masak nasi gurih langsung di rice cooker dengan takaran santan yang sama.' },
      { title: 'Tambah Pete', description: 'Taburkan pete goreng untuk aroma dan rasa yang lebih mantap.' }
    ],
    ingredients: [
      { name: 'Beras', detail: '500 gram, cuci bersih', role: 'Bahan utama nasi liwet yang pulen.' },
      { name: 'Santan Kelapa', detail: '750 ml', role: 'Memberikan rasa gurih khas nasi liwet.' },
      { name: 'Ayam Kampung', detail: '1/2 ekor, rebus lalu suwir', role: 'Lauk utama yang lembut dan gurih.' },
      { name: 'Daun Salam & Serai', detail: '3 lembar & 2 batang', role: 'Aroma wangi yang meresap ke nasi.' },
      { name: 'Labu Siam', detail: '1 buah, iris korek api', role: 'Bahan sambal goreng pelengkap.' },
      { name: 'Telur Pindang', detail: '4 butir', role: 'Pelengkap klasik penyajian liwet Solo.' }
    ],
    instructions: [
      { title: 'Masak Nasi Gurih', text: 'Masak beras dengan santan, daun salam, serai, dan garam hingga tanak dan pulen.' },
      { title: 'Rebus & Suwir Ayam', text: 'Rebus ayam dengan bumbu bawang dan ketumbar hingga empuk, lalu suwir-suwir dagingnya.' },
      { title: 'Buat Areh', text: 'Masak santan kental dengan sedikit tepung beras sambil diaduk hingga mengental seperti bubur gurih.' },
      { title: 'Sajikan', text: 'Tata nasi di daun pisang, beri ayam suwir, areh, telur pindang, dan sambal goreng labu siam.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-ayam-woku-manado',
    title: 'Ayam Woku Manado Pedas',
    description: 'Ayam bumbu woku khas Manado yang pedas harum dengan kemangi, daun jeruk, dan cabai rawit melimpah.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Ayam_Woku_Manado-1.jpg/960px-Ayam_Woku_Manado-1.jpg',
    prepTime: '20 Mins',
    cookTime: '35 Mins',
    difficulty: 'Medium',
    calories: '420 kcal',
    category: 'Main Course',
    region: 'Sulawesi',
    spicy: true,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/sxCxXUICb-c',
    nutrition: { protein: '26g', fat: '24g', carbs: '10g' },
    variations: [
      { title: 'Woku Belanga Kering', description: 'Masak lebih lama hingga kuah menyusut dan bumbu menempel pekat.' },
      { title: 'Ganti Ikan', description: 'Bumbu yang sama cocok untuk ikan tongkol atau kakap.' }
    ],
    ingredients: [
      { name: 'Ayam', detail: '1 ekor, potong 12', role: 'Protein utama yang menyerap bumbu woku.' },
      { name: 'Cabai Rawit Merah', detail: '20 buah', role: 'Sumber pedas khas masakan Manado.' },
      { name: 'Kemangi', detail: '2 ikat, petik daunnya', role: 'Aroma segar penanda woku.' },
      { name: 'Daun Jeruk & Serai', detail: '6 lembar & 2 batang', role: 'Wangi rempah yang mengangkat rasa.' },
      { name: 'Kunyit & Jahe', detail: '2 ruas masing-masing', role: 'Warna kuning dan kehangatan bumbu.' },
      { name: 'Tomat', detail: '2 buah, potong-potong', role: 'Memberi rasa asam segar seimbang.' }
    ],
    instructions: [
      { title: 'Haluskan Bumbu', text: 'Haluskan cabai, bawang merah, bawang putih, kunyit, dan jahe.' },
      { title: 'Tumis Bumbu', text: 'Tumis bumbu halus dengan serai dan daun jeruk hingga harum dan matang.' },
      { title: 'Masak Ayam', text: 'Masukkan ayam, aduk hingga berubah warna, tuang sedikit air, masak hingga empuk dan bumbu meresap.' },
      { title: 'Finishing Kemangi', text: 'Masukkan tomat dan kemangi, masak sebentar hingga layu, koreksi garam.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-coto-makassar',
    title: 'Coto Makassar Kuah Rempah',
    description: 'Sop daging dan jeroan sapi khas Makassar dengan kuah rempah kacang yang pekat, disajikan bersama ketupat dan sambal tauco.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Coto_Makassar-dish.JPG/960px-Coto_Makassar-dish.JPG',
    prepTime: '30 Mins',
    cookTime: '2 Hours',
    difficulty: 'Hard',
    calories: '450 kcal',
    category: 'Main Course',
    region: 'Sulawesi',
    spicy: true,
    servings: '6 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/rDJLAxjZ114',
    nutrition: { protein: '28g', fat: '26g', carbs: '14g' },
    variations: [
      { title: 'Tanpa Jeroan', description: 'Gunakan daging sapi saja untuk versi yang lebih ringan.' },
      { title: 'Ekstra Kacang', description: 'Tambahkan kacang sangrai untuk kuah lebih pekat.' }
    ],
    ingredients: [
      { name: 'Daging Sapi & Jeroan', detail: '1 kg, rebus empuk', role: 'Isi utama coto yang lembut.' },
      { name: 'Kacang Tanah Sangrai', detail: '150 gram, haluskan', role: 'Pengental dan pemberi rasa gurih kuah.' },
      { name: 'Air Cucian Beras', detail: '2 liter', role: 'Kuah khas coto yang gurih ringan.' },
      { name: 'Serai & Lengkuas', detail: '4 batang & 2 ruas', role: 'Aroma rempah dasar kuah.' },
      { name: 'Ketumbar, Jintan, Pala', detail: '1 sdt masing-masing', role: 'Rempah hangat penanda coto.' },
      { name: 'Ketupat & Sambal Tauco', detail: 'secukupnya', role: 'Pendamping wajib penyajian.' }
    ],
    instructions: [
      { title: 'Rebus Daging', text: 'Rebus daging dan jeroan dengan serai hingga empuk, potong-potong, saring kaldunya.' },
      { title: 'Tumis Bumbu', text: 'Tumis bumbu halus bawang, ketumbar, jintan, dan pala hingga harum.' },
      { title: 'Satukan Kuah', text: 'Masukkan bumbu tumis dan kacang halus ke kaldu, masak hingga kuah mengental dan berminyak.' },
      { title: 'Sajikan', text: 'Tata daging di mangkuk, siram kuah panas, taburi daun bawang dan bawang goreng, sajikan dengan ketupat.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-bubur-manado-tinutuan',
    title: 'Bubur Manado Tinutuan',
    description: 'Bubur sayuran khas Manado dengan labu kuning, jagung, singkong, dan kangkung, disajikan dengan sambal roa dan ikan asin.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/Tinutuan_bubur_Manado.JPG/960px-Tinutuan_bubur_Manado.JPG',
    prepTime: '20 Mins',
    cookTime: '40 Mins',
    difficulty: 'Easy',
    calories: '310 kcal',
    category: 'Main Course',
    region: 'Sulawesi',
    spicy: true,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/Xw34gx14Lbg',
    nutrition: { protein: '9g', fat: '6g', carbs: '58g' },
    variations: [
      { title: 'Tambah Ubi Jalar', description: 'Ubi menambah manis dan kekentalan bubur.' },
      { title: 'Versi Tanpa Singkong', description: 'Ganti singkong dengan kentang untuk tekstur lebih lembut.' }
    ],
    ingredients: [
      { name: 'Beras', detail: '200 gram', role: 'Dasar bubur yang lembut.' },
      { name: 'Labu Kuning', detail: '300 gram, potong dadu', role: 'Warna kuning dan rasa manis alami.' },
      { name: 'Jagung Manis', detail: '1 buah, pipil', role: 'Tekstur dan manis segar.' },
      { name: 'Singkong', detail: '150 gram, potong kecil', role: 'Pengental alami bubur.' },
      { name: 'Kangkung & Kemangi', detail: '1 ikat masing-masing', role: 'Sayuran hijau khas tinutuan.' },
      { name: 'Ikan Asin & Sambal Roa', detail: 'secukupnya', role: 'Pelengkap gurih pedas saat penyajian.' }
    ],
    instructions: [
      { title: 'Masak Beras', text: 'Masak beras dengan air banyak hingga mulai pecah menjadi bubur.' },
      { title: 'Masukkan Umbi & Labu', text: 'Tambahkan singkong, labu kuning, dan jagung, masak hingga semua empuk dan menyatu.' },
      { title: 'Bumbui', text: 'Beri garam dan sedikit gula, aduk hingga bubur kental berwarna kuning.' },
      { title: 'Sayuran Terakhir', text: 'Masukkan kangkung dan kemangi, masak sebentar hingga layu, sajikan dengan ikan asin dan sambal.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-ketoprak-jakarta',
    title: 'Ketoprak Jakarta Bumbu Kacang',
    description: 'Lontong, bihun, tauge, dan tahu goreng disiram bumbu kacang bawang khas Jakarta, ditaburi kerupuk dan bawang goreng.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/Ketoprak_Boplo.JPG/960px-Ketoprak_Boplo.JPG',
    prepTime: '20 Mins',
    cookTime: '15 Mins',
    difficulty: 'Easy',
    calories: '390 kcal',
    category: 'Main Course',
    region: 'Jawa',
    spicy: true,
    servings: '2 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/baKKkc-NMDA',
    nutrition: { protein: '13g', fat: '19g', carbs: '42g' },
    variations: [
      { title: 'Pakai Telur Rebus', description: 'Tambahkan telur rebus untuk protein ekstra.' },
      { title: 'Bumbu Lebih Encer', description: 'Tambahkan air hangat sedikit demi sedikit sesuai selera.' }
    ],
    ingredients: [
      { name: 'Lontong', detail: '2 buah, potong-potong', role: 'Karbohidrat utama ketoprak.' },
      { name: 'Bihun', detail: '100 gram, seduh', role: 'Tekstur lembut pelengkap.' },
      { name: 'Tauge', detail: '150 gram, seduh air panas', role: 'Kesegaran renyah.' },
      { name: 'Tahu Putih', detail: '4 buah, goreng', role: 'Protein nabati gurih.' },
      { name: 'Kacang Tanah Goreng', detail: '150 gram', role: 'Dasar bumbu kacang.' },
      { name: 'Bawang Putih & Cabai Rawit', detail: '2 siung & 5 buah', role: 'Aroma dan pedas khas bumbu ketoprak.' }
    ],
    instructions: [
      { title: 'Siapkan Isi', text: 'Seduh bihun dan tauge, goreng tahu hingga berkulit, potong lontong.' },
      { title: 'Ulek Bumbu', text: 'Ulek bawang putih, cabai, garam, dan gula merah, tambahkan kacang halus dan air hangat hingga kental.' },
      { title: 'Tata Piring', text: 'Susun lontong, bihun, tauge, dan tahu di piring saji.' },
      { title: 'Siram & Sajikan', text: 'Siram bumbu kacang melimpah, beri kecap manis, bawang goreng, dan kerupuk.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-siomay-bandung',
    title: 'Siomay Bandung Sambal Kacang',
    description: 'Siomay ikan tenggiri kukus khas Bandung lengkap dengan tahu, kentang, telur, dan pare, disiram sambal kacang kental.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/Siomay_Bandung.jpg/960px-Siomay_Bandung.jpg',
    prepTime: '30 Mins',
    cookTime: '25 Mins',
    difficulty: 'Medium',
    calories: '360 kcal',
    category: 'Appetizer',
    region: 'Jawa',
    spicy: true,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/hW6CNrPvSHk',
    nutrition: { protein: '17g', fat: '16g', carbs: '36g' },
    variations: [
      { title: 'Siomay Ayam', description: 'Ganti tenggiri dengan ayam giling untuk versi ekonomis.' },
      { title: 'Sambal Lebih Pedas', description: 'Tambahkan cabai rawit rebus ke sambal kacang.' }
    ],
    ingredients: [
      { name: 'Ikan Tenggiri Giling', detail: '500 gram', role: 'Bahan utama siomay yang gurih.' },
      { name: 'Tepung Tapioka', detail: '150 gram', role: 'Pengikat tekstur kenyal.' },
      { name: 'Labu Siam Parut', detail: '100 gram, peras', role: 'Menjaga siomay tetap lembut.' },
      { name: 'Tahu, Kentang, Telur, Pare', detail: 'secukupnya', role: 'Pelengkap kukusan khas Bandung.' },
      { name: 'Kacang Tanah Goreng', detail: '200 gram', role: 'Dasar sambal kacang.' },
      { name: 'Jeruk Limau', detail: '2 buah', role: 'Aroma segar saat penyajian.' }
    ],
    instructions: [
      { title: 'Buat Adonan', text: 'Campur ikan giling, tapioka, labu siam, bawang putih, garam, dan gula hingga rata.' },
      { title: 'Bentuk Siomay', text: 'Sendokkan adonan membentuk bola kasar, isi juga ke tahu dan pare.' },
      { title: 'Kukus', text: 'Kukus siomay beserta kentang dan telur selama 20 menit hingga matang.' },
      { title: 'Sajikan', text: 'Potong-potong, siram sambal kacang, kecap manis, dan perasan jeruk limau.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-klepon-gula-aren',
    title: 'Klepon Gula Aren Lumer',
    description: 'Bola ketan hijau pandan berisi gula aren cair yang lumer di mulut, dibalut kelapa parut gurih.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Klepon.JPG/960px-Klepon.JPG',
    prepTime: '25 Mins',
    cookTime: '15 Mins',
    difficulty: 'Easy',
    calories: '210 kcal',
    category: 'Dessert',
    region: 'Jawa',
    spicy: false,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/M2asgYKevVU',
    nutrition: { protein: '3g', fat: '7g', carbs: '34g' },
    variations: [
      { title: 'Klepon Ubi Ungu', description: 'Campur adonan dengan ubi ungu kukus untuk warna berbeda.' },
      { title: 'Isi Gula Kelapa', description: 'Gula kelapa memberi rasa karamel yang lebih lembut.' }
    ],
    ingredients: [
      { name: 'Tepung Ketan', detail: '250 gram', role: 'Kulit klepon yang kenyal.' },
      { name: 'Air Pandan', detail: '200 ml hangat', role: 'Warna hijau dan aroma wangi.' },
      { name: 'Gula Aren', detail: '100 gram, sisir halus', role: 'Isian manis yang lumer.' },
      { name: 'Kelapa Parut', detail: '1/2 butir, kukus dengan garam', role: 'Balutan gurih khas klepon.' },
      { name: 'Garam', detail: '1/2 sdt', role: 'Penyeimbang rasa manis.' }
    ],
    instructions: [
      { title: 'Uleni Adonan', text: 'Campur tepung ketan, garam, dan air pandan hangat sedikit demi sedikit hingga kalis.' },
      { title: 'Isi Gula Aren', text: 'Ambil adonan, pipihkan, isi gula aren, bulatkan rapat tanpa celah.' },
      { title: 'Rebus', text: 'Rebus dalam air mendidih hingga klepon mengapung, angkat dan tiriskan.' },
      { title: 'Balut Kelapa', text: 'Gulingkan klepon hangat di kelapa parut kukus hingga rata.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-gudeg-jogja',
    title: 'Gudeg Jogja Nangka Muda',
    description: 'Nangka muda dimasak perlahan dengan santan dan gula aren hingga cokelat legit khas Yogyakarta, disajikan dengan krecek dan telur pindang.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/Nasi_Gudeg.jpg/960px-Nasi_Gudeg.jpg',
    prepTime: '30 Mins',
    cookTime: '4 Hours',
    difficulty: 'Hard',
    calories: '460 kcal',
    category: 'Main Course',
    region: 'Jawa',
    spicy: false,
    servings: '6 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/_jD64GEb1zg',
    nutrition: { protein: '14g', fat: '22g', carbs: '50g' },
    variations: [
      { title: 'Gudeg Kering', description: 'Masak hingga benar-benar kering agar lebih awet.' },
      { title: 'Pakai Panci Presto', description: 'Mempercepat empuknya nangka, lalu lanjutkan pengeringan di wajan.' }
    ],
    ingredients: [
      { name: 'Nangka Muda', detail: '1 kg, potong-potong', role: 'Bahan utama gudeg yang legit.' },
      { name: 'Santan Kelapa', detail: '1,5 liter', role: 'Kuah gurih yang meresap perlahan.' },
      { name: 'Gula Aren', detail: '200 gram', role: 'Warna cokelat dan manis khas gudeg.' },
      { name: 'Daun Jati & Daun Salam', detail: '3 lembar masing-masing', role: 'Pewarna alami kemerahan.' },
      { name: 'Telur Rebus', detail: '6 butir', role: 'Telur pindang pelengkap.' },
      { name: 'Krecek & Ayam', detail: 'secukupnya', role: 'Lauk pendamping penyajian.' }
    ],
    instructions: [
      { title: 'Rebus Nangka', text: 'Rebus nangka muda sebentar, buang airnya untuk mengurangi getah.' },
      { title: 'Masak Perlahan', text: 'Masak nangka dengan santan, gula aren, bumbu halus, dan daun jati dengan api kecil.' },
      { title: 'Ungkep Hingga Cokelat', text: 'Masak 3-4 jam hingga santan menyusut, nangka empuk dan berwarna cokelat gelap.' },
      { title: 'Sajikan', text: 'Sajikan gudeg dengan nasi, krecek pedas, telur pindang, dan ayam.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-opor-ayam',
    title: 'Opor Ayam Kuah Santan',
    description: 'Ayam dimasak dalam kuah santan kuning lembut berempah ketumbar dan jintan, hidangan wajib Lebaran bersama ketupat.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Opor_Ayam_Telur_Pindang.JPG/960px-Opor_Ayam_Telur_Pindang.JPG',
    prepTime: '20 Mins',
    cookTime: '45 Mins',
    difficulty: 'Medium',
    calories: '430 kcal',
    category: 'Main Course',
    region: 'Jawa',
    spicy: false,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/AMegomagooQ',
    nutrition: { protein: '25g', fat: '29g', carbs: '12g' },
    variations: [
      { title: 'Opor Putih', description: 'Lewatkan kunyit untuk kuah putih khas Jawa Tengah.' },
      { title: 'Tambah Kentang', description: 'Kentang membuat kuah lebih kental dan mengenyangkan.' }
    ],
    ingredients: [
      { name: 'Ayam Kampung', detail: '1 ekor, potong 8', role: 'Protein utama opor.' },
      { name: 'Santan Kelapa', detail: '1 liter', role: 'Kuah gurih lembut khas opor.' },
      { name: 'Ketumbar & Jintan', detail: '1 sdm & 1 sdt, sangrai', role: 'Rempah penanda aroma opor.' },
      { name: 'Serai & Daun Salam', detail: '2 batang & 3 lembar', role: 'Wangi segar kuah santan.' },
      { name: 'Kunyit', detail: '1 ruas', role: 'Warna kuning pucat opor.' },
      { name: 'Telur Rebus', detail: '4 butir', role: 'Pelengkap klasik.' }
    ],
    instructions: [
      { title: 'Tumis Bumbu', text: 'Tumis bumbu halus bawang, ketumbar, jintan, dan kunyit dengan serai hingga harum.' },
      { title: 'Masak Ayam', text: 'Masukkan ayam, aduk hingga berubah warna dan bumbu meresap.' },
      { title: 'Tuang Santan', text: 'Tuang santan, masak api kecil sambil diaduk agar tidak pecah hingga ayam empuk.' },
      { title: 'Sajikan', text: 'Masukkan telur rebus, koreksi garam, sajikan hangat dengan ketupat dan bawang goreng.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-ikan-arsik-batak',
    title: 'Ikan Arsik Khas Batak',
    description: 'Ikan mas dimasak kering dengan andaliman, kecombrang, dan asam cikala khas Batak Toba, pedas getir yang khas.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Arsik_Ikan_Mas_1.jpg/960px-Arsik_Ikan_Mas_1.jpg',
    prepTime: '25 Mins',
    cookTime: '40 Mins',
    difficulty: 'Medium',
    calories: '380 kcal',
    category: 'Main Course',
    region: 'Sumatra',
    spicy: true,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/yQ62qbSEMEQ',
    nutrition: { protein: '27g', fat: '18g', carbs: '9g' },
    variations: [
      { title: 'Arsik Ikan Nila', description: 'Nila lebih mudah didapat dengan rasa tetap gurih.' },
      { title: 'Lebih Berkuah', description: 'Tambahkan air untuk versi arsik berkuah.' }
    ],
    ingredients: [
      { name: 'Ikan Mas', detail: '1 kg, bersihkan', role: 'Ikan utama arsik yang gurih.' },
      { name: 'Andaliman', detail: '1 sdm', role: 'Pedas getir khas Batak.' },
      { name: 'Kecombrang', detail: '2 batang, iris', role: 'Aroma segar yang unik.' },
      { name: 'Kacang Panjang', detail: '150 gram', role: 'Alas dan pelengkap arsik.' },
      { name: 'Asam Cikala / Asam Gelugur', detail: '3 buah', role: 'Rasa asam khas arsik.' },
      { name: 'Cabai Merah & Bawang Batak', detail: '10 buah & 1 ikat', role: 'Pedas dan aroma bawang khas.' }
    ],
    instructions: [
      { title: 'Susun Alas', text: 'Tata kacang panjang, serai, dan kecombrang di dasar wajan.' },
      { title: 'Letakkan Ikan', text: 'Susun ikan mas di atas alas, lumuri bumbu halus andaliman dan cabai.' },
      { title: 'Masak Kering', text: 'Tuang sedikit air, masak api kecil hingga air menyusut dan bumbu meresap tanpa mengaduk ikan.' },
      { title: 'Sajikan', text: 'Angkat perlahan agar ikan utuh, sajikan dengan nasi hangat.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-pecel-madiun',
    title: 'Pecel Madiun Bumbu Kacang',
    description: 'Sayuran rebus disiram sambal kacang kental berdaun jeruk khas Madiun, disajikan di pincuk daun pisang dengan rempeyek.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/Nasi_Pecel_Khas_Madiun.jpg/960px-Nasi_Pecel_Khas_Madiun.jpg',
    prepTime: '20 Mins',
    cookTime: '15 Mins',
    difficulty: 'Easy',
    calories: '370 kcal',
    category: 'Main Course',
    region: 'Jawa',
    spicy: true,
    servings: '2 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/DQPYJyTwWsU',
    nutrition: { protein: '12g', fat: '18g', carbs: '40g' },
    variations: [
      { title: 'Pecel Pincuk Komplet', description: 'Tambahkan telur, tempe, dan serundeng.' },
      { title: 'Sambal Kering Simpan', description: 'Simpan sambal kering di kulkas, seduh saat akan dipakai.' }
    ],
    ingredients: [
      { name: 'Sayuran Rebus', detail: '300 gram kangkung, tauge, kacang panjang', role: 'Isi utama pecel yang segar.' },
      { name: 'Kacang Tanah Goreng', detail: '200 gram', role: 'Dasar sambal pecel.' },
      { name: 'Daun Jeruk', detail: '5 lembar', role: 'Aroma khas sambal pecel Madiun.' },
      { name: 'Kencur', detail: '1 ruas', role: 'Wangi hangat penanda pecel.' },
      { name: 'Gula Merah & Asam Jawa', detail: '60 gram & 1 sdm', role: 'Manis asam seimbang.' },
      { name: 'Rempeyek Kacang', detail: 'secukupnya', role: 'Pelengkap renyah wajib.' }
    ],
    instructions: [
      { title: 'Rebus Sayuran', text: 'Rebus sayuran bergantian hingga layu tetapi tetap hijau, tiriskan.' },
      { title: 'Ulek Sambal', text: 'Ulek cabai, bawang putih, kencur, daun jeruk, garam, dan gula merah, campur kacang halus.' },
      { title: 'Seduh Sambal', text: 'Tuang air hangat sedikit demi sedikit hingga sambal kental mengkilap.' },
      { title: 'Sajikan', text: 'Tata nasi dan sayuran di pincuk daun pisang, siram sambal, beri rempeyek.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  },
  {
    customId: 'resep-ayam-pop-padang',
    title: 'Ayam Pop Padang Lembut',
    description: 'Ayam tanpa kulit direbus air kelapa lalu digoreng sekilas, pucat lembut khas rumah makan Padang dengan sambal merah.',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/Ayam_pop.JPG/960px-Ayam_pop.JPG',
    prepTime: '20 Mins',
    cookTime: '40 Mins',
    difficulty: 'Medium',
    calories: '400 kcal',
    category: 'Main Course',
    region: 'Sumatra',
    spicy: true,
    servings: '4 Servings',
    youtubeUrl: 'https://www.youtube-nocookie.com/embed/kt14bkDEJGY',
    nutrition: { protein: '27g', fat: '22g', carbs: '8g' },
    variations: [
      { title: 'Tanpa Digoreng', description: 'Ayam rebus langsung disajikan untuk versi lebih ringan.' },
      { title: 'Sambal Hijau', description: 'Ganti sambal merah dengan sambal hijau Padang.' }
    ],
    ingredients: [
      { name: 'Ayam Kampung', detail: '1 ekor, buang kulit', role: 'Ciri khas ayam pop yang pucat.' },
      { name: 'Air Kelapa', detail: '1 liter', role: 'Perebus yang membuat ayam gurih lembut.' },
      { name: 'Bawang Putih', detail: '6 siung, haluskan', role: 'Bumbu dasar ayam pop.' },
      { name: 'Daun Salam & Serai', detail: '3 lembar & 2 batang', role: 'Aroma wangi rebusan.' },
      { name: 'Santan Kental', detail: '100 ml', role: 'Olesan gurih sebelum digoreng.' },
      { name: 'Sambal Merah Padang', detail: 'secukupnya', role: 'Pendamping pedas khas.' }
    ],
    instructions: [
      { title: 'Rebus Ayam', text: 'Rebus ayam dengan air kelapa, bawang putih, daun salam, dan garam hingga empuk.' },
      { title: 'Oles Santan', text: 'Angkat ayam, olesi santan kental, diamkan sebentar.' },
      { title: 'Goreng Sekilas', text: 'Goreng dalam minyak panas sebentar saja hingga permukaan kesat, tetap pucat.' },
      { title: 'Sajikan', text: 'Sajikan dengan sambal merah, daun singkong rebus, dan nasi hangat.' }
    ],
    rating: 0,
    ratingCount: 0,
    authorName: 'Resepedia Official',
    isDefault: true
  }
];

export const FALLBACK_RECIPES: RecipeDocument[] = SEED_RECIPES.map((data) => {
  const shortId = data.customId.replace('resep-', '').substring(0, 6);
  const slug = generateSlug(data.title, shortId);
  const ingredientNames = data.ingredients.map((i) => i.name.toLowerCase().trim());
  const searchKeywords = generateKeywords(data.title, data.region, data.ingredients);

  return {
    id: data.customId,
    slug,
    ...data,
    authorId: data.authorId || null,
    ingredientNames,
    searchKeywords,
    createdAt: 1710000000000,
  };
});

export function getFallbackRecipeBySlugOrId(slugOrId: string): RecipeDocument | null {
  return (
    FALLBACK_RECIPES.find((r) => r.slug === slugOrId || r.id === slugOrId) || null
  );
}
