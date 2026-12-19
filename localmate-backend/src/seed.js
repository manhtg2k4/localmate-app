require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('./models/User');
const GuideProfile = require('./models/GuideProfile');
const Location = require('./models/Location');
const Booking = require('./models/Booking');
const Payment = require('./models/Payment');
const Review = require('./models/Review');
const Wallet = require('./models/Wallet');
const WithdrawalRequest = require('./models/WithdrawalRequest');
const GuideSchedule = require('./models/GuideSchedule');
const Message = require('./models/Message');
const Notification = require('./models/Notification');
const Bookmark = require('./models/Bookmark');

const seedDatabase = async () => {
  const isStandalone = mongoose.connection.readyState !== 1;
  if (isStandalone) {
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/localmate';
    await mongoose.connect(uri);
    console.log('🌱 Connected to MongoDB for comprehensive seeding...');
  } else {
    console.log('🌱 Seeding database on active connection...');
  }

  // 1. Clear existing database collections
  await Promise.all([
    User.deleteMany({}),
    GuideProfile.deleteMany({}),
    Location.deleteMany({}),
    Booking.deleteMany({}),
    Payment.deleteMany({}),
    Review.deleteMany({}),
    Wallet.deleteMany({}),
    WithdrawalRequest.deleteMany({}),
    GuideSchedule.deleteMany({}),
    Message.deleteMany({}),
    Notification.deleteMany({}),
    Bookmark.deleteMany({})
  ]);

  console.log('🧹 Cleaned existing collections.');

  // Password hashes
  const adminHash = await bcrypt.hash('admin123', 12);
  const commonHash = await bcrypt.hash('password123', 12);

  // 2. Create Admin User
  const adminUser = await User.create({
    email: 'admin@localmate.com',
    passwordHash: adminHash,
    fullName: 'Quản trị viên hệ thống',
    phone: '+84901234567',
    role: 'ADMIN',
    nationality: 'Việt Nam',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    isVerified: true
  });

  // 3. Create Diverse Tourist Users
  const touristsData = [
    {
      email: 'tourist@test.com',
      passwordHash: commonHash,
      fullName: 'John Smith',
      nationality: 'Mỹ',
      phone: '+15551234567',
      role: 'TOURIST',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
      isVerified: true
    },
    {
      email: 'sarah@test.com',
      passwordHash: commonHash,
      fullName: 'Sarah Jenkins',
      nationality: 'Anh',
      phone: '+447911123456',
      role: 'TOURIST',
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      isVerified: true
    },
    {
      email: 'kenji@test.com',
      passwordHash: commonHash,
      fullName: 'Kenji Sato',
      nationality: 'Nhật Bản',
      phone: '+819012345678',
      role: 'TOURIST',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      isVerified: true
    },
    {
      email: 'linh@test.com',
      passwordHash: commonHash,
      fullName: 'Trần Thùy Linh',
      nationality: 'Việt Nam',
      phone: '0987654321',
      role: 'TOURIST',
      avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150',
      isVerified: true
    },
    {
      email: 'david@test.com',
      passwordHash: commonHash,
      fullName: 'David Dupont',
      nationality: 'Pháp',
      phone: '+33612345678',
      role: 'TOURIST',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      isVerified: true
    }
  ];

  const tourists = await User.insertMany(touristsData);
  const [john, sarah, kenji, linh, david] = tourists;

  // 4. Create Guide Users (6 Approved + 2 Pending for Admin Review testing)
  const guideUsersData = [
    // Approved Guides
    {
      email: 'guide@test.com',
      passwordHash: commonHash,
      fullName: 'Nguyễn Văn Minh',
      nationality: 'Việt Nam',
      phone: '0912345678',
      role: 'GUIDE',
      avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
      isVerified: true
    },
    {
      email: 'huong@test.com',
      passwordHash: commonHash,
      fullName: 'Lê Thị Thu Hương',
      nationality: 'Việt Nam',
      phone: '0923456789',
      role: 'GUIDE',
      avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
      isVerified: true
    },
    {
      email: 'nam@test.com',
      passwordHash: commonHash,
      fullName: 'Trần Hải Nam',
      nationality: 'Việt Nam',
      phone: '0934567890',
      role: 'GUIDE',
      avatarUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150',
      isVerified: true
    },
    {
      email: 'anh@test.com',
      passwordHash: commonHash,
      fullName: 'Phạm Hoàng Anh',
      nationality: 'Việt Nam',
      phone: '0945678901',
      role: 'GUIDE',
      avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
      isVerified: true
    },
    {
      email: 'thao@test.com',
      passwordHash: commonHash,
      fullName: 'Vũ Phương Thảo',
      nationality: 'Việt Nam',
      phone: '0956789012',
      role: 'GUIDE',
      avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
      isVerified: true
    },
    {
      email: 'tuan@test.com',
      passwordHash: commonHash,
      fullName: 'Đặng Anh Tuấn',
      nationality: 'Việt Nam',
      phone: '0967890123',
      role: 'GUIDE',
      avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
      isVerified: true
    },
    // Pending Guides for Admin Approval testing
    {
      email: 'pending1@test.com',
      passwordHash: commonHash,
      fullName: 'Hoàng Quốc Bảo',
      nationality: 'Việt Nam',
      phone: '0978901234',
      role: 'GUIDE',
      avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
      isVerified: true
    },
    {
      email: 'pending2@test.com',
      passwordHash: commonHash,
      fullName: 'Nguyễn Mai Chi',
      nationality: 'Việt Nam',
      phone: '0989012345',
      role: 'GUIDE',
      avatarUrl: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150',
      isVerified: true
    }
  ];

  const guideUsers = await User.insertMany(guideUsersData);

  // 5. Create Guide Profiles
  const guideProfilesData = [
    {
      userId: guideUsers[0]._id, // Minh - Hanoi
      bio: 'Người Hà Nội gốc với hơn 5 năm kinh nghiệm dẫn khách quốc tế. Chuyên các quán ăn bí mật trong Phố Cổ, kiến trúc Pháp thuộc địa và các làng nghề truyền thống.',
      languages: ['Tiếng Anh', 'Tiếng Việt', 'Tiếng Pháp'],
      hourlyRate: 75000,
      dailyRate: 510000,
      ratingAvg: 4.9,
      totalReviews: 28,
      totalTours: 52,
      areas: ['Hà Nội', 'Ninh Bình', 'Hạ Long'],
      yearsExperience: 5,
      isApproved: true,
      approvedAt: new Date('2025-01-10'),
      idCardImages: ['https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=400'],
      certificates: ['https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?w=400'],
      galleryImages: [
        'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500',
        'https://images.unsplash.com/photo-1528127269322-539801943592?w=500'
      ]
    },
    {
      userId: guideUsers[1]._id, // Huong - Da Nang & Hoi An
      bio: 'Đam mê văn hóa miền Trung, nghề làm đèn lồng truyền thống ở phố cổ Hội An và những điểm ngắm biển ít người biết trên bán đảo Sơn Trà.',
      languages: ['Tiếng Anh', 'Tiếng Việt', 'Tiếng Hàn'],
      hourlyRate: 65000,
      dailyRate: 440000,
      ratingAvg: 4.8,
      totalReviews: 22,
      totalTours: 38,
      areas: ['Đà Nẵng', 'Hội An', 'Huế'],
      yearsExperience: 4,
      isApproved: true,
      approvedAt: new Date('2025-02-15'),
      idCardImages: ['https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=400'],
      certificates: ['https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?w=400']
    },
    {
      userId: guideUsers[2]._id, // Nam - Ho Chi Minh City
      bio: 'Người Sài Gòn thứ thiệt, am hiểu lịch sử, các quán bar trên sân thượng, văn hóa cà phê vỉa hè và nhịp sống sông nước miền Tây.',
      languages: ['Tiếng Anh', 'Tiếng Việt', 'Tiếng Nhật'],
      hourlyRate: 80000,
      dailyRate: 540000,
      ratingAvg: 5.0,
      totalReviews: 35,
      totalTours: 68,
      areas: ['Hồ Chí Minh', 'Đồng bằng sông Cửu Long', 'Vũng Tàu'],
      yearsExperience: 6,
      isApproved: true,
      approvedAt: new Date('2024-11-20'),
      idCardImages: ['https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=400']
    },
    {
      userId: guideUsers[3]._id, // Hoang Anh - Ninh Binh
      bio: 'Sinh ra và lớn lên ở Tràng An. Là người chèo thuyền và đạp xe lành nghề, thuộc từng hang động, đỉnh núi đá vôi và đầm sen vắng khách du lịch.',
      languages: ['Tiếng Anh', 'Tiếng Việt'],
      hourlyRate: 60000,
      dailyRate: 410000,
      ratingAvg: 4.7,
      totalReviews: 18,
      totalTours: 29,
      areas: ['Ninh Bình', 'Hà Nội'],
      yearsExperience: 3,
      isApproved: true,
      approvedAt: new Date('2025-03-01')
    },
    {
      userId: guideUsers[4]._id, // Thao - Hue
      bio: 'Tốt nghiệp ngành Lịch sử, chuyên về Hoàng thành triều Nguyễn, các công thức ẩm thực cung đình và những truyền thuyết về sông Hương.',
      languages: ['Tiếng Anh', 'Tiếng Việt', 'Tiếng Đức'],
      hourlyRate: 65000,
      dailyRate: 440000,
      ratingAvg: 4.9,
      totalReviews: 20,
      totalTours: 34,
      areas: ['Huế', 'Đà Nẵng'],
      yearsExperience: 4,
      isApproved: true,
      approvedAt: new Date('2025-02-01')
    },
    {
      userId: guideUsers[5]._id, // Tuan - Sa Pa
      bio: 'Yêu thích trekking và nghiên cứu văn hóa các dân tộc. Dẫn các chuyến leo núi Fansipan, ngắm ruộng bậc thang thung lũng Mường Hoa và ở homestay bản địa.',
      languages: ['Tiếng Anh', 'Tiếng Việt', "Tiếng H'Mông"],
      hourlyRate: 90000,
      dailyRate: 610000,
      ratingAvg: 4.8,
      totalReviews: 24,
      totalTours: 44,
      areas: ['Sa Pa', 'Hà Giang'],
      yearsExperience: 5,
      isApproved: true,
      approvedAt: new Date('2025-01-05')
    },
    // Pending Guide 1 (For testing Admin GuideApproval page)
    {
      userId: guideUsers[6]._id, // Bao - Nha Trang
      bio: 'Huấn luyện viên lặn biển có chứng chỉ, đam mê biển đảo. Mong được duyệt để dẫn tour tham quan đảo và du lịch sinh thái ven biển vịnh Nha Trang.',
      languages: ['Tiếng Anh', 'Tiếng Việt', 'Tiếng Nga'],
      hourlyRate: 100000,
      dailyRate: 680000,
      ratingAvg: 0,
      totalReviews: 0,
      totalTours: 0,
      areas: ['Nha Trang', 'Cam Ranh'],
      yearsExperience: 2,
      isApproved: false,
      idCardImages: ['https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=400'],
      certificates: ['https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?w=400']
    },
    // Pending Guide 2 (For testing Admin GuideApproval page)
    {
      userId: guideUsers[7]._id, // Mai Chi - Phu Quoc
      bio: 'Người dân đảo, đam mê các vườn tiêu, du thuyền ngắm hoàng hôn, câu mực đêm và các tour khám phá ẩm thực hải sản.',
      languages: ['Tiếng Anh', 'Tiếng Việt'],
      hourlyRate: 55000,
      dailyRate: 370000,
      ratingAvg: 0,
      totalReviews: 0,
      totalTours: 0,
      areas: ['Phú Quốc'],
      yearsExperience: 3,
      isApproved: false,
      idCardImages: ['https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=400'],
      certificates: ['https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?w=400']
    }
  ];

  const guideProfiles = await GuideProfile.insertMany(guideProfilesData);
  const [minhGuide, huongGuide, namGuide, anhGuide, thaoGuide, tuanGuide] = guideProfiles;

  // 6. Create Wallets for Approved Guides
  await Wallet.insertMany([
    { guideId: minhGuide._id, balance: 1200000, totalEarned: 11700000 },
    { guideId: huongGuide._id, balance: 850000, totalEarned: 7400000 },
    { guideId: namGuide._id, balance: 1800000, totalEarned: 16300000 },
    { guideId: anhGuide._id, balance: 550000, totalEarned: 5200000 },
    { guideId: thaoGuide._id, balance: 700000, totalEarned: 6600000 },
    { guideId: tuanGuide._id, balance: 1100000, totalEarned: 11900000 }
  ]);

  // 7. Create Withdrawal Requests (for testing Admin Payout tab)
  await WithdrawalRequest.insertMany([
    {
      guideId: minhGuide._id,
      amount: 450000,
      bankName: 'Vietcombank',
      accountNumber: '0011004567890',
      accountHolder: 'NGUYEN VAN MINH',
      status: 'pending',
      createdAt: new Date('2026-06-20')
    },
    {
      guideId: huongGuide._id,
      amount: 550000,
      bankName: 'Techcombank',
      accountNumber: '19034567890123',
      accountHolder: 'LE THI THU HUONG',
      status: 'pending',
      createdAt: new Date('2026-06-22')
    },
    {
      guideId: namGuide._id,
      amount: 1000000,
      bankName: 'MB Bank',
      accountNumber: '0934567890',
      accountHolder: 'TRAN HAI NAM',
      status: 'completed',
      adminNote: 'Đã chuyển khoản qua NAPAS 24/7',
      processedAt: new Date('2026-06-15'),
      createdAt: new Date('2026-06-14')
    },
    {
      guideId: tuanGuide._id,
      amount: 1200000,
      bankName: 'BIDV',
      accountNumber: '12345678901234',
      accountHolder: 'DANG ANH TUAN',
      status: 'completed',
      adminNote: 'Chuyển khoản theo lô #TX8821',
      processedAt: new Date('2026-06-10'),
      createdAt: new Date('2026-06-09')
    }
  ]);

  // 8. Create 20+ Iconic Vietnam Locations
  const locationsData = [
    // Hanoi
    {
      name: 'Hồ Hoàn Kiếm',
      description: 'Hồ nước xanh ngọc biểu tượng giữa lòng Hà Nội, có Tháp Rùa, đền Ngọc Sơn và cầu Thê Húc màu đỏ.',
      category: 'CULTURE',
      city: 'Hà Nội',
      district: 'Hoàn Kiếm',
      address: 'Đinh Tiên Hoàng, Hàng Trống, Hoàn Kiếm, Hà Nội',
      coordinates: { type: 'Point', coordinates: [105.8542, 21.0285] },
      ratingAvg: 4.8,
      priceRange: 'FREE',
      tags: ['biểu tượng', 'yên bình', 'đi bộ', 'lịch sử', 'chụp ảnh'],
      images: [
        'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800',
        'https://images.unsplash.com/photo-1528127269322-539801943592?w=800'
      ],
      isActive: true,
      viewCount: 1450
    },
    {
      name: 'Phố Cổ Hà Nội',
      description: '36 phố phường nghề lâu đời được gìn giữ từ thế kỷ 11, nổi tiếng với ẩm thực đường phố nhộn nhịp và các công trình kiến trúc Pháp thuộc địa.',
      category: 'CULTURE',
      city: 'Hà Nội',
      district: 'Hoàn Kiếm',
      address: 'Phố Cổ, Hoàn Kiếm, Hà Nội',
      coordinates: { type: 'Point', coordinates: [105.8490, 21.0340] },
      ratingAvg: 4.7,
      priceRange: 'FREE',
      tags: ['ẩm thực đường phố', 'cổ kính', 'mua sắm', 'về đêm', 'văn hóa'],
      images: ['https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800'],
      isActive: true,
      viewCount: 1890
    },
    {
      name: 'Văn Miếu - Quốc Tử Giám',
      description: 'Trường đại học quốc gia đầu tiên của Việt Nam, xây dựng năm 1070 để thờ Khổng Tử, với những bia đá đặt trên lưng rùa và các khoảng sân cổ kính.',
      category: 'CULTURE',
      city: 'Hà Nội',
      district: 'Đống Đa',
      address: '58 Quốc Tử Giám, Đống Đa, Hà Nội',
      coordinates: { type: 'Point', coordinates: [105.8354, 21.0269] },
      ratingAvg: 4.6,
      priceRange: 'BUDGET',
      tags: ['lịch sử', 'giáo dục', 'kiến trúc', 'đền chùa', 'unesco'],
      images: ['https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=800'],
      isActive: true,
      viewCount: 980
    },
    {
      name: 'Phở Gia Truyền Bát Đàn',
      description: 'Phở bò nấu bằng bếp củi nổi tiếng từ thập niên 1960, nước dùng trong và đậm đà, thịt nạm mềm.',
      category: 'FOOD',
      city: 'Hà Nội',
      district: 'Hoàn Kiếm',
      address: '49 Bát Đàn, Cửa Đông, Hoàn Kiếm, Hà Nội',
      coordinates: { type: 'Point', coordinates: [105.8465, 21.0336] },
      ratingAvg: 4.6,
      priceRange: 'BUDGET',
      tags: ['phở', 'bữa sáng', 'chính gốc', 'truyền thống', 'nên thử'],
      images: ['https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=800'],
      isActive: true,
      viewCount: 1120
    },
    {
      name: 'Hồ Tây',
      description: 'Hồ nước ngọt lớn nhất Hà Nội, lý tưởng để đạp xe ngắm hoàng hôn, ghé quán cà phê ven hồ và thăm chùa Trấn Quốc.',
      category: 'NATURE',
      city: 'Hà Nội',
      district: 'Tây Hồ',
      address: 'Thanh Niên, Yên Phụ, Tây Hồ, Hà Nội',
      coordinates: { type: 'Point', coordinates: [105.8234, 21.0557] },
      ratingAvg: 4.7,
      priceRange: 'FREE',
      tags: ['hoàng hôn', 'đạp xe', 'cà phê', 'yên bình', 'hồ'],
      images: ['https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800'],
      isActive: true,
      viewCount: 840
    },
    // Ha Long
    {
      name: 'Vịnh Hạ Long',
      description: 'Di sản thế giới UNESCO nổi tiếng toàn cầu với hàng nghìn đảo đá vôi hùng vĩ nhô lên giữa làn nước xanh ngọc.',
      category: 'NATURE',
      city: 'Hạ Long',
      district: 'Thành phố Hạ Long',
      address: 'Bãi Cháy, Hạ Long, Quảng Ninh',
      coordinates: { type: 'Point', coordinates: [107.1839, 20.9101] },
      ratingAvg: 4.9,
      priceRange: 'EXPENSIVE',
      tags: ['unesco', 'du thuyền', 'chèo kayak', 'hang động', 'cảnh đẹp'],
      images: ['https://images.unsplash.com/photo-1528127269322-539801943592?w=800'],
      isActive: true,
      viewCount: 2300
    },
    // Ninh Binh
    {
      name: 'Quần thể danh thắng Tràng An',
      description: 'Di sản thế giới kép của UNESCO với các tuyến đi thuyền qua hang động trên dòng sông trong xanh, bao quanh bởi những vách đá vôi sừng sững.',
      category: 'NATURE',
      city: 'Ninh Bình',
      district: 'Hoa Lư',
      address: 'Tràng An, Hoa Lư, Ninh Bình',
      coordinates: { type: 'Point', coordinates: [105.9125, 20.2506] },
      ratingAvg: 4.9,
      priceRange: 'MODERATE',
      tags: ['unesco', 'đi thuyền', 'hang động', 'thiên nhiên', 'phong cảnh'],
      images: ['https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800'],
      isActive: true,
      viewCount: 1650
    },
    {
      name: 'Hang Múa',
      description: 'Leo 500 bậc đá lên đỉnh Long Sơn để ngắm toàn cảnh 360 độ thung lũng sông Tam Cốc.',
      category: 'NATURE',
      city: 'Ninh Bình',
      district: 'Hoa Lư',
      address: 'Khê Hạ, Ninh Xuân, Hoa Lư, Ninh Bình',
      coordinates: { type: 'Point', coordinates: [105.9382, 20.2317] },
      ratingAvg: 4.8,
      priceRange: 'BUDGET',
      tags: ['leo núi', 'điểm ngắm cảnh', 'rồng', 'chụp ảnh', 'toàn cảnh'],
      images: ['https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800'],
      isActive: true,
      viewCount: 1200
    },
    // Da Nang & Hoi An
    {
      name: 'Bãi biển Mỹ Khê',
      description: 'Bãi biển cát trắng nổi tiếng dài dọc theo Đà Nẵng, sóng êm, nhiều quán hải sản và các môn thể thao dưới nước.',
      category: 'NATURE',
      city: 'Đà Nẵng',
      district: 'Sơn Trà',
      address: 'Võ Nguyên Giáp, Sơn Trà, Đà Nẵng',
      coordinates: { type: 'Point', coordinates: [108.2468, 16.0544] },
      ratingAvg: 4.7,
      priceRange: 'FREE',
      tags: ['biển', 'bơi lội', 'hải sản', 'thư giãn', 'thể thao dưới nước'],
      images: ['https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800'],
      isActive: true,
      viewCount: 1540
    },
    {
      name: 'Cầu Rồng',
      description: 'Cây cầu hình rồng ấn tượng bắc qua sông Hàn, phun lửa và nước thật vào mỗi tối thứ Bảy và Chủ nhật.',
      category: 'ENTERTAINMENT',
      city: 'Đà Nẵng',
      district: 'Hải Châu',
      address: 'Nguyễn Văn Linh, Hải Châu, Đà Nẵng',
      coordinates: { type: 'Point', coordinates: [108.2272, 16.0610] },
      ratingAvg: 4.7,
      priceRange: 'FREE',
      tags: ['phun lửa', 'về đêm', 'cầu', 'biểu tượng', 'đèn thành phố'],
      images: ['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800'],
      isActive: true,
      viewCount: 1320
    },
    {
      name: 'Phố Cổ Hội An',
      description: 'Thương cảng cổ duyên dáng được UNESCO công nhận, với đèn lồng lụa rực rỡ, nhà gỗ cổ, tiệm may đo và các quán ăn bên sông.',
      category: 'CULTURE',
      city: 'Hội An',
      district: 'Hội An',
      address: 'Phố cổ Hội An, Hội An, Quảng Nam',
      coordinates: { type: 'Point', coordinates: [108.3380, 15.8801] },
      ratingAvg: 4.9,
      priceRange: 'MODERATE',
      tags: ['đèn lồng', 'unesco', 'phố cổ', 'đạp xe', 'lãng mạn'],
      images: ['https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800'],
      isActive: true,
      viewCount: 2600
    },
    {
      name: 'Cơm Gà Bà Buội',
      description: 'Cơm gà Hội An nổi tiếng lâu đời, nấu với nghệ, thịt gà ta xé phay và rau thơm tươi địa phương.',
      category: 'FOOD',
      city: 'Hội An',
      district: 'Hội An',
      address: '22 Phan Chu Trinh, Hội An, Quảng Nam',
      coordinates: { type: 'Point', coordinates: [108.3288, 15.8775] },
      ratingAvg: 4.5,
      priceRange: 'BUDGET',
      tags: ['cơm gà', 'lâu đời', 'đặc sản địa phương', 'bữa trưa', 'nên ăn'],
      images: ['https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800'],
      isActive: true,
      viewCount: 890
    },
    // Hue
    {
      name: 'Đại Nội Huế',
      description: 'Hoàng thành có tường bao của các vua triều Nguyễn, với những cổng thành, đền miếu, vườn cảnh và điện các nguy nga.',
      category: 'CULTURE',
      city: 'Huế',
      district: 'Thành phố Huế',
      address: 'Thượng Thành, Huế, Thừa Thiên Huế',
      coordinates: { type: 'Point', coordinates: [107.5786, 16.4697] },
      ratingAvg: 4.8,
      priceRange: 'MODERATE',
      tags: ['cung điện', 'triều đại', 'lịch sử', 'kiến trúc', 'unesco'],
      images: ['https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800'],
      isActive: true,
      viewCount: 1420
    },
    {
      name: 'Chùa Thiên Mụ',
      description: 'Ngôi chùa bảy tầng hình bát giác cổ kính, lặng lẽ bên bờ sông Hương từ năm 1601.',
      category: 'RELIGIOUS',
      city: 'Huế',
      district: 'Hương Long',
      address: 'Kim Long, Hương Long, Huế',
      coordinates: { type: 'Point', coordinates: [107.5451, 16.4528] },
      ratingAvg: 4.6,
      priceRange: 'FREE',
      tags: ['chùa', 'ngắm sông', 'yên bình', 'tâm linh', 'biểu tượng'],
      images: ['https://images.unsplash.com/photo-1548013146-72479768bada?w=800'],
      isActive: true,
      viewCount: 760
    },
    // Ho Chi Minh City
    {
      name: 'Chợ Bến Thành',
      description: 'Khu chợ trung tâm lâu đời với vô số gian hàng sống động bán vải vóc, đồ thủ công, cà phê hạt và các món ăn vặt địa phương.',
      category: 'SHOPPING',
      city: 'Hồ Chí Minh',
      district: 'Quận 1',
      address: 'Lê Lợi, Bến Thành, Quận 1, Hồ Chí Minh',
      coordinates: { type: 'Point', coordinates: [106.6982, 10.7725] },
      ratingAvg: 4.4,
      priceRange: 'BUDGET',
      tags: ['chợ', 'quà lưu niệm', 'cà phê', 'nhộn nhịp', 'mua sắm'],
      images: ['https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=800'],
      isActive: true,
      viewCount: 1780
    },
    {
      name: 'Dinh Độc Lập',
      description: 'Địa danh biểu tượng của lịch sử miền Nam Việt Nam, còn giữ nguyên các phòng làm việc của tổng thống, hầm chỉ huy thời chiến và khu vườn.',
      category: 'CULTURE',
      city: 'Hồ Chí Minh',
      district: 'Quận 1',
      address: '135 Nam Kỳ Khởi Nghĩa, Quận 1, Hồ Chí Minh',
      coordinates: { type: 'Point', coordinates: [106.6953, 10.7770] },
      ratingAvg: 4.6,
      priceRange: 'BUDGET',
      tags: ['lịch sử', 'địa danh', 'kiến trúc', 'hầm', 'bảo tàng'],
      images: ['https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=800'],
      isActive: true,
      viewCount: 1190
    },
    {
      name: 'Phố Đi Bộ Nguyễn Huệ',
      description: 'Đại lộ đi bộ nhộn nhịp với những tòa nhà cổ, chung cư cà phê thời thượng, nghệ sĩ đường phố và đài phun nước.',
      category: 'ENTERTAINMENT',
      city: 'Hồ Chí Minh',
      district: 'Quận 1',
      address: 'Nguyễn Huệ, Quận 1, Hồ Chí Minh',
      coordinates: { type: 'Point', coordinates: [106.7032, 10.7738] },
      ratingAvg: 4.7,
      priceRange: 'FREE',
      tags: ['về đêm', 'đi bộ', 'cà phê', 'nhịp sống đô thị', 'đài phun nước'],
      images: ['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800'],
      isActive: true,
      viewCount: 1620
    },
    // Sa Pa
    {
      name: 'Đỉnh Fansipan',
      description: 'Nóc nhà Đông Dương ở độ cao 3.143 m, mang đến biển mây ngoạn mục, có thể lên bằng cáp treo hoặc trekking.',
      category: 'NATURE',
      city: 'Sa Pa',
      district: 'Sa Pa',
      address: 'Fansipan Legend, Sa Pa, Lào Cai',
      coordinates: { type: 'Point', coordinates: [103.7750, 22.3033] },
      ratingAvg: 4.9,
      priceRange: 'EXPENSIVE',
      tags: ['núi', 'biển mây', 'cáp treo', 'leo núi', 'nóc nhà Đông Dương'],
      images: ['https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800'],
      isActive: true,
      viewCount: 2100
    },
    {
      name: 'Thung Lũng Mường Hoa',
      description: "Những thửa ruộng bậc thang ngoạn mục khắc trên sườn núi, điểm xuyết các bản làng của người H'Mông và Dao Đỏ.",
      category: 'NATURE',
      city: 'Sa Pa',
      district: 'Sa Pa',
      address: 'Mường Hoa, Sa Pa, Lào Cai',
      coordinates: { type: 'Point', coordinates: [103.8741, 22.3167] },
      ratingAvg: 4.8,
      priceRange: 'BUDGET',
      tags: ['ruộng bậc thang', 'trekking', 'bản làng dân tộc', 'phong cảnh', 'homestay'],
      images: ['https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800'],
      isActive: true,
      viewCount: 1450
    }
  ];

  const locations = await Location.insertMany(locationsData);
  const [hoanKiem, oldQuarter, vanMieu, batDan, westLake, haLong, trangAn, muaCave, myKhe, dragonBridge, hoiAnTown, baBuoi, imperialHue] = locations;

  // 9. Create Guide Schedules (Available time slots)
  const today = new Date();
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
  const nextWeek = new Date(today); nextWeek.setDate(today.getDate() + 7);

  // Schedule days are stored at 00:00 UTC (same as PUT /guides/me/schedule).
  const dayStart = (d) => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  await GuideSchedule.insertMany([
    {
      guideId: minhGuide._id,
      date: dayStart(tomorrow),
      slots: [
        { startTime: '08:00', endTime: '12:00', status: 'available' },
        { startTime: '13:30', endTime: '17:30', status: 'available' }
      ]
    },
    {
      guideId: huongGuide._id,
      date: dayStart(tomorrow),
      slots: [
        { startTime: '09:00', endTime: '13:00', status: 'available' },
        { startTime: '15:00', endTime: '19:00', status: 'available' }
      ]
    },
    {
      guideId: namGuide._id,
      date: dayStart(nextWeek),
      slots: [
        { startTime: '08:30', endTime: '12:30', status: 'available' },
        { startTime: '14:00', endTime: '18:00', status: 'available' }
      ]
    }
  ]);

  // 10. Create Realistic Bookings across 2026 (Completed, Confirmed, Pending, Cancelled)
  const bookingsData = [
    // Completed Bookings (Monthly Financial Spread Jan - Jun)
    {
      touristId: john._id,
      guideId: minhGuide._id,
      locationId: hoanKiem._id,
      bookingDate: new Date('2026-01-15'),
      startTime: '09:00',
      endTime: '13:00',
      totalHours: 4,
      type: 'HOURLY',
      basePrice: 300000,
      platformFee: 75000,
      totalAmount: 300000,
      status: 'COMPLETED',
      specialRequests: 'Muốn chụp ảnh ở nhiều góc đẹp quanh Tháp Rùa.',
      completedAt: new Date('2026-01-15T13:30:00')
    },
    {
      touristId: sarah._id,
      guideId: minhGuide._id,
      locationId: oldQuarter._id,
      bookingDate: new Date('2026-02-18'),
      startTime: '14:00',
      endTime: '18:00',
      totalHours: 4,
      type: 'HOURLY',
      basePrice: 300000,
      platformFee: 75000,
      totalAmount: 300000,
      status: 'COMPLETED',
      specialRequests: 'Ưu tiên các món ăn đường phố chay.',
      completedAt: new Date('2026-02-18T18:30:00')
    },
    {
      touristId: kenji._id,
      guideId: huongGuide._id,
      locationId: hoiAnTown._id,
      bookingDate: new Date('2026-03-10'),
      startTime: '08:30',
      endTime: '16:30',
      totalHours: 8,
      type: 'DAILY',
      basePrice: 440000,
      platformFee: 110000,
      totalAmount: 440000,
      status: 'COMPLETED',
      specialRequests: 'Muốn ghé xưởng làm đèn lồng.',
      completedAt: new Date('2026-03-10T17:00:00')
    },
    {
      touristId: david._id,
      guideId: namGuide._id,
      locationId: locations[14]._id, // Ben Thanh
      bookingDate: new Date('2026-04-12'),
      startTime: '09:00',
      endTime: '17:00',
      totalHours: 8,
      type: 'DAILY',
      basePrice: 540000,
      platformFee: 135000,
      totalAmount: 540000,
      status: 'COMPLETED',
      specialRequests: 'Tour tìm hiểu lịch sử và kiến trúc Pháp thuộc địa.',
      completedAt: new Date('2026-04-12T17:30:00')
    },
    {
      touristId: linh._id,
      guideId: anhGuide._id,
      locationId: trangAn._id,
      bookingDate: new Date('2026-05-05'),
      startTime: '08:00',
      endTime: '12:00',
      totalHours: 4,
      type: 'HOURLY',
      basePrice: 240000,
      platformFee: 60000,
      totalAmount: 240000,
      status: 'COMPLETED',
      specialRequests: 'Đi thuyền theo tuyến số 3 ở Tràng An.',
      completedAt: new Date('2026-05-05T12:30:00')
    },
    {
      touristId: john._id,
      guideId: thaoGuide._id,
      locationId: imperialHue._id,
      bookingDate: new Date('2026-05-22'),
      startTime: '09:00',
      endTime: '13:00',
      totalHours: 4,
      type: 'HOURLY',
      basePrice: 260000,
      platformFee: 65000,
      totalAmount: 260000,
      status: 'COMPLETED',
      specialRequests: 'Tour tìm hiểu lịch sử Hoàng thành.',
      completedAt: new Date('2026-05-22T13:30:00')
    },
    {
      touristId: sarah._id,
      guideId: tuanGuide._id,
      locationId: locations[17]._id, // Fansipan
      bookingDate: new Date('2026-06-08'),
      startTime: '08:00',
      endTime: '16:00',
      totalHours: 8,
      type: 'DAILY',
      basePrice: 610000,
      platformFee: 152500,
      totalAmount: 610000,
      status: 'COMPLETED',
      specialRequests: 'Cần tư vấn trekking lên đỉnh Fansipan.',
      completedAt: new Date('2026-06-08T16:30:00')
    },
    {
      touristId: kenji._id,
      guideId: minhGuide._id,
      locationId: vanMieu._id,
      bookingDate: new Date('2026-06-15'),
      startTime: '09:00',
      endTime: '12:00',
      totalHours: 3,
      type: 'HOURLY',
      basePrice: 225000,
      platformFee: 56250,
      totalAmount: 225000,
      status: 'COMPLETED',
      specialRequests: 'Tìm hiểu lịch sử ngôi đền và thư pháp.',
      completedAt: new Date('2026-06-15T12:30:00')
    },
    // Confirmed Upcoming Bookings
    {
      touristId: john._id,
      guideId: minhGuide._id,
      locationId: westLake._id,
      bookingDate: tomorrow,
      startTime: '09:00',
      endTime: '13:00',
      totalHours: 4,
      type: 'HOURLY',
      basePrice: 300000,
      platformFee: 75000,
      totalAmount: 300000,
      status: 'CONFIRMED',
      specialRequests: 'Đạp xe ngắm hoàng hôn quanh Hồ Tây.'
    },
    {
      touristId: sarah._id,
      guideId: huongGuide._id,
      locationId: myKhe._id,
      bookingDate: tomorrow,
      startTime: '15:00',
      endTime: '19:00',
      totalHours: 4,
      type: 'HOURLY',
      basePrice: 260000,
      platformFee: 65000,
      totalAmount: 260000,
      status: 'CONFIRMED',
      specialRequests: 'Mong được gợi ý quán hải sản cho bữa tối sau khi dạo biển.'
    },
    // Pending Bookings (Awaiting Guide Action)
    {
      touristId: david._id,
      guideId: minhGuide._id,
      locationId: haLong._id,
      bookingDate: nextWeek,
      startTime: '08:00',
      endTime: '16:00',
      totalHours: 8,
      type: 'DAILY',
      basePrice: 510000,
      platformFee: 127500,
      totalAmount: 510000,
      status: 'PENDING',
      specialRequests: 'Sắp xếp du thuyền riêng trong ngày ở Vịnh Hạ Long.'
    },
    {
      touristId: linh._id,
      guideId: namGuide._id,
      locationId: locations[16]._id, // Nguyen Hue
      bookingDate: nextWeek,
      startTime: '18:00',
      endTime: '21:00',
      totalHours: 3,
      type: 'HOURLY',
      basePrice: 240000,
      platformFee: 60000,
      totalAmount: 240000,
      status: 'PENDING',
      specialRequests: 'Tour khám phá các quán bar sân thượng buổi tối.'
    },
    // Cancelled Booking
    {
      touristId: kenji._id,
      guideId: anhGuide._id,
      locationId: muaCave._id,
      bookingDate: new Date('2026-05-18'),
      startTime: '14:00',
      endTime: '18:00',
      totalHours: 4,
      type: 'HOURLY',
      basePrice: 240000,
      platformFee: 60000,
      totalAmount: 240000,
      status: 'CANCELLED',
      cancelledBy: kenji._id,
      cancelReason: 'Lịch bay thay đổi do thời tiết xấu.'
    },
    // Rejected Booking
    {
      touristId: david._id,
      guideId: huongGuide._id,
      locationId: dragonBridge._id,
      bookingDate: new Date('2026-04-20'),
      startTime: '19:00',
      endTime: '22:00',
      totalHours: 3,
      type: 'HOURLY',
      basePrice: 195000,
      platformFee: 48750,
      totalAmount: 195000,
      status: 'REJECTED',
      cancelReason: 'Hướng dẫn viên có việc gia đình vào tối hôm đó.'
    }
  ];

  const bookings = await Booking.insertMany(bookingsData);

  // 11. Create Payments for Bookings
  const paymentsData = bookings.map((b, idx) => ({
    bookingId: b._id,
    stripePaymentIntentId: `pi_test_${b._id.toString().slice(-8)}_${idx}`,
    amount: b.totalAmount,
    platformFee: b.platformFee,
    guideAmount: b.basePrice - b.platformFee,
    currency: 'vnd',
    status: b.status === 'COMPLETED' ? 'RELEASED' : (b.status === 'CONFIRMED' ? 'HELD' : 'PENDING'),
    paidAt: b.status !== 'PENDING' ? new Date(b.createdAt) : undefined,
    releasedAt: b.status === 'COMPLETED' ? b.completedAt : undefined
  }));

  await Payment.insertMany(paymentsData);

  // 12. Create Authentic Reviews for Completed Bookings
  const reviewsData = [
    {
      bookingId: bookings[0]._id,
      touristId: john._id,
      guideId: minhGuide._id,
      rating: 5,
      comment: 'Minh là hướng dẫn viên tuyệt vời! Anh ấy chỉ cho tôi những con hẻm bí mật ở Hà Nội và các góc ngắm Tháp Rùa mà hướng dẫn viên thông thường không biết. Rất đáng thử, 10/10!'
    },
    {
      bookingId: bookings[1]._id,
      touristId: sarah._id,
      guideId: minhGuide._id,
      rating: 5,
      comment: 'Tour ẩm thực tuyệt vời! Minh thiết kế cả hành trình ăn đường phố phù hợp với chế độ ăn chay của tôi. Quán cà phê trứng thật sự rất ngon.'
    },
    {
      bookingId: bookings[2]._id,
      touristId: kenji._id,
      guideId: huongGuide._id,
      rating: 5,
      comment: 'Hương rất lịch sự, am hiểu và nói tiếng Anh lưu loát. Cô ấy đã sắp xếp một buổi riêng với nghệ nhân làm đèn lồng ở Hội An cho chúng tôi. Một trải nghiệm tuyệt vời!'
    },
    {
      bookingId: bookings[3]._id,
      touristId: david._id,
      guideId: namGuide._id,
      rating: 5,
      comment: 'Nam thuộc Sài Gòn như lòng bàn tay! Anh ấy kể rất hay về lịch sử, kiến trúc Pháp và dẫn tôi đi ăn bánh mì ngon nhất thành phố.'
    },
    {
      bookingId: bookings[4]._id,
      touristId: linh._id,
      guideId: anhGuide._id,
      rating: 4,
      comment: 'Hoàng Anh rất nhiệt tình và chu đáo, chèo thuyền đưa đi các hang động Tràng An rất đẹp và an toàn!'
    },
    {
      bookingId: bookings[5]._id,
      touristId: john._id,
      guideId: thaoGuide._id,
      rating: 5,
      comment: 'Thảo đã làm Hoàng thành sống động qua những câu chuyện cung đình hấp dẫn. Một hướng dẫn viên cực kỳ thân thiện và lịch sự ở Huế!'
    },
    {
      bookingId: bookings[6]._id,
      touristId: sarah._id,
      guideId: tuanGuide._id,
      rating: 5,
      comment: 'Hướng dẫn viên trekking tuyệt vời ở Sa Pa! Tuấn luôn đảm bảo an toàn cho chúng tôi trên các cung đường núi và giới thiệu những homestay địa phương rất dễ thương.'
    }
  ];

  await Review.insertMany(reviewsData);

  // 13. Create Realistic Chat Messages for Active & Completed Bookings
  const messagesData = [
    {
      bookingId: bookings[8]._id, // Tomorrow's booking between John & Minh
      senderId: john._id,
      receiverId: guideUsers[0]._id,
      text: 'Chào Minh! Tôi rất mong chờ tour Hồ Tây ngày mai.',
      isRead: true,
      createdAt: new Date(Date.now() - 3600000 * 5)
    },
    {
      bookingId: bookings[8]._id,
      senderId: guideUsers[0]._id,
      receiverId: john._id,
      text: 'Chào John! Mọi thứ đã sẵn sàng. Tôi sẽ mang theo hai chiếc xe đạp thành phố loại tốt. Hẹn gặp bạn lúc 9:00 sáng ở cổng chùa Trấn Quốc nhé!',
      isRead: true,
      createdAt: new Date(Date.now() - 3600000 * 4)
    },
    {
      bookingId: bookings[8]._id,
      senderId: john._id,
      receiverId: guideUsers[0]._id,
      text: 'Tuyệt vời, cảm ơn Minh!',
      isRead: false,
      createdAt: new Date(Date.now() - 3600000 * 2)
    },
    {
      bookingId: bookings[9]._id, // Tomorrow's booking between Sarah & Huong
      senderId: sarah._id,
      receiverId: guideUsers[1]._id,
      text: 'Chào Hương, chỗ gặp gần biển Mỹ Khê có dễ gửi xe không?',
      isRead: true,
      createdAt: new Date(Date.now() - 3600000 * 6)
    },
    {
      bookingId: bookings[9]._id,
      senderId: guideUsers[1]._id,
      receiverId: sarah._id,
      text: 'Chào Sarah! Có chứ, ngay cạnh quán cà phê ven biển có bãi đỗ xe rộng. Tôi sẽ đợi ở lối vào có hàng dừa, đeo thẻ LocalMate.',
      isRead: true,
      createdAt: new Date(Date.now() - 3600000 * 3)
    }
  ];

  await Message.insertMany(messagesData);

  // 14. Create Notifications for Users
  const notificationsData = [
    {
      userId: john._id,
      title: 'Đặt lịch thành công! ✅',
      body: 'Hướng dẫn viên Nguyễn Văn Minh đã xác nhận tour Hồ Tây ngày mai của bạn.',
      type: 'booking_confirmed',
      data: { bookingId: bookings[8]._id },
      isRead: false
    },
    {
      userId: guideUsers[0]._id,
      title: 'Có yêu cầu đặt lịch mới! 🎉',
      body: 'David Dupont đã yêu cầu tour cả ngày ở Vịnh Hạ Long.',
      type: 'booking_new',
      data: { bookingId: bookings[10]._id },
      isRead: false
    },
    {
      userId: guideUsers[0]._id,
      title: 'Đã xử lý rút tiền! 💵',
      body: 'Yêu cầu rút 450.000 ₫ của bạn đang được xử lý.',
      type: 'system',
      isRead: true
    },
    {
      userId: sarah._id,
      title: 'Đặt lịch thành công! ✅',
      body: 'Hướng dẫn viên Lê Thị Thu Hương đã xác nhận tour Đà Nẵng của bạn.',
      type: 'booking_confirmed',
      data: { bookingId: bookings[9]._id },
      isRead: true
    }
  ];

  await Notification.insertMany(notificationsData);

  // 15. Create Bookmarks (Favorites)
  await Bookmark.insertMany([
    { userId: john._id, targetType: 'guide', targetId: minhGuide._id },
    { userId: john._id, targetType: 'location', targetId: hoanKiem._id },
    { userId: sarah._id, targetType: 'guide', targetId: huongGuide._id },
    { userId: sarah._id, targetType: 'location', targetId: hoiAnTown._id },
    { userId: kenji._id, targetType: 'location', targetId: trangAn._id }
  ]);

  console.log('\n======================================================');
  console.log('🎉 COMPREHENSIVE LOCALMATE SEED DATA CREATED SUCCESSFULLY!');
  console.log('======================================================');
  console.log('👤 Admin Portal:   admin@localmate.com   / admin123');
  console.log('✈️ Tourist Account: tourist@test.com     / password123 (John Smith)');
  console.log('   Other Tourists:  sarah@test.com, kenji@test.com, linh@test.com');
  console.log('🧭 Guide Account:   guide@test.com       / password123 (Nguyễn Văn Minh - Hanoi)');
  console.log('   Other Guides:    huong@test.com (Da Nang), nam@test.com (Saigon), anh@test.com (Ninh Binh)');
  console.log('⏳ Pending Guides:  pending1@test.com, pending2@test.com (For Admin Guide Approval testing)');
  console.log('📍 Locations:       20+ Destinations across Hanoi, Da Nang, Hoi An, HCMC, Sa Pa, Hue, Ha Long');
  console.log('📅 Bookings:        16 Bookings (Completed, Confirmed, Pending, Cancelled)');
  console.log('💰 Payouts:         4 Withdrawal Requests (Pending & Completed for Admin Reports testing)');
  console.log('======================================================\n');

  if (isStandalone) {
    await mongoose.disconnect();
  }
};

if (require.main === module) {
  seedDatabase().catch(err => {
    console.error('❌ Error during seeding:', err);
    process.exit(1);
  });
}

module.exports = { seedDatabase };
