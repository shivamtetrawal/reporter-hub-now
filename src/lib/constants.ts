// Indian States and Districts
export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand",
  "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"
] as const;

export const DISTRICTS_BY_STATE: Record<string, string[]> = {
  "Maharashtra": [
    "Mumbai", "Mumbai Suburban", "Thane", "Pune", "Nagpur", "Nashik",
    "Aurangabad", "Solapur", "Kolhapur", "Sangli", "Satara", "Ratnagiri",
    "Sindhudurg", "Ahmednagar", "Jalgaon", "Dhule", "Nandurbar", "Buldhana",
    "Akola", "Washim", "Amravati", "Yavatmal", "Wardha", "Chandrapur",
    "Bhandara", "Gondia", "Gadchiroli", "Parbhani", "Hingoli", "Nanded",
    "Osmanabad", "Latur", "Beed", "Jalna", "Raigad", "Palghar"
  ],
  "Delhi": [
    "Central Delhi", "East Delhi", "New Delhi", "North Delhi", "North East Delhi",
    "North West Delhi", "Shahdara", "South Delhi", "South East Delhi",
    "South West Delhi", "West Delhi"
  ],
  "Karnataka": [
    "Bangalore Urban", "Bangalore Rural", "Mysore", "Mangalore", "Hubli-Dharwad",
    "Belgaum", "Gulbarga", "Davangere", "Bellary", "Shimoga", "Tumkur",
    "Raichur", "Bidar", "Hassan", "Mandya", "Chikmagalur", "Udupi"
  ],
  "Tamil Nadu": [
    "Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem",
    "Tirunelveli", "Erode", "Vellore", "Thoothukudi", "Thanjavur",
    "Kancheepuram", "Tiruppur", "Dindigul", "Cuddalore", "Nagercoil"
  ],
  "Gujarat": [
    "Ahmedabad", "Surat", "Vadodara", "Rajkot", "Bhavnagar",
    "Jamnagar", "Junagadh", "Gandhinagar", "Anand", "Bharuch",
    "Morbi", "Mehsana", "Valsad", "Navsari", "Patan"
  ],
  "Uttar Pradesh": [
    "Lucknow", "Kanpur", "Ghaziabad", "Agra", "Varanasi",
    "Meerut", "Allahabad", "Bareilly", "Aligarh", "Moradabad",
    "Saharanpur", "Gorakhpur", "Noida", "Firozabad", "Jhansi"
  ],
  "West Bengal": [
    "Kolkata", "Howrah", "Darjeeling", "Siliguri", "Durgapur",
    "Asansol", "Bardhaman", "Malda", "Jalpaiguri", "Cooch Behar",
    "Purulia", "Bankura", "Midnapore", "Hooghly", "Nadia"
  ],
  "Rajasthan": [
    "Jaipur", "Jodhpur", "Udaipur", "Kota", "Bikaner",
    "Ajmer", "Alwar", "Bhilwara", "Sikar", "Pali",
    "Bharatpur", "Sri Ganganagar", "Nagaur", "Chittorgarh", "Jhunjhunu"
  ],
  "Andhra Pradesh": [
    "Visakhapatnam", "Vijayawada", "Guntur", "Nellore", "Kurnool",
    "Kadapa", "Tirupati", "Rajahmundry", "Kakinada", "Anantapur",
    "Eluru", "Ongole", "Srikakulam", "Vizianagaram", "Machilipatnam"
  ],
  "Telangana": [
    "Hyderabad", "Warangal", "Nizamabad", "Karimnagar", "Khammam",
    "Mahbubnagar", "Nalgonda", "Adilabad", "Sangareddy", "Medak"
  ],
  "Kerala": [
    "Thiruvananthapuram", "Kochi", "Kozhikode", "Thrissur", "Kollam",
    "Alappuzha", "Palakkad", "Malappuram", "Kannur", "Kottayam",
    "Kasaragod", "Pathanamthitta", "Idukki", "Wayanad"
  ]
};

// Add default districts for states not explicitly listed
INDIAN_STATES.forEach(stateName => {
  if (!DISTRICTS_BY_STATE[stateName]) {
    DISTRICTS_BY_STATE[stateName] = [stateName];
  }
});

export const NEWS_CATEGORIES = [
  { value: "crime", label: "Crime", color: "badge-crime" },
  { value: "sports", label: "Sports", color: "badge-sports" },
  { value: "health", label: "Health", color: "badge-national" },
  { value: "food", label: "Food", color: "badge-entertainment" },
  { value: "shops", label: "Shops", color: "badge-business" },
  { value: "political", label: "Political", color: "badge-politics" },
  { value: "adhyatm", label: "Adhyatm", color: "badge-international" },
  { value: "science", label: "Science", color: "badge-technology" },
  { value: "education", label: "Education", color: "badge-sports" },
  { value: "riktiyan", label: "Riktiyan", color: "badge-crime" },
  { value: "tour_and_travels", label: "Tour & Travels", color: "badge-national" },
  { value: "online_services", label: "Online Services", color: "badge-technology" },
  { value: "motivation", label: "Motivation", color: "badge-entertainment" },
  { value: "bhakti", label: "Bhakti", color: "badge-international" },
  { value: "yatra", label: "Yatra", color: "badge-national" },
  { value: "dharm", label: "Dharm", color: "badge-politics" },
  { value: "lok_sanskriti", label: "Lok Sanskriti", color: "badge-entertainment" },
  { value: "art", label: "Art", color: "badge-sports" },
  { value: "comedy", label: "Comedy", color: "badge-business" },
  { value: "national", label: "National", color: "badge-national" },
  { value: "international", label: "International", color: "badge-international" },
  { value: "entertainment", label: "Entertainment", color: "badge-entertainment" },
  { value: "politics", label: "Politics", color: "badge-politics" },
  { value: "technology", label: "Technology", color: "badge-technology" },
  { value: "business", label: "Business", color: "badge-business" },
  { value: "environment", label: "Environment", color: "badge-technology" },
  { value: "local", label: "Local", color: "badge-entertainment" },
  { value: "social", label: "Social", color: "badge-technology" },
  { value: "administration", label: "Administration", color: "badge-politics" },
] as const;

export type NewsCategory = typeof NEWS_CATEGORIES[number]["value"];

export const USER_ROLES = [
  { value: "free", label: "Free User", description: "Watch news with ads, explore content", price: 0 },
  { value: "paid", label: "Supporter", description: "Ad-free experience, support journalism", price: 560, period: "year" },
  { value: "reporter", label: "Reporter", description: "Upload news, earn from likes & referrals", yearlyPrice: 3000, monthlyPrice: 300 },
  { value: "channel", label: "Channel", description: "Create your channel, post videos/images/text like YouTube", yearlyPrice: 1000, monthlyPrice: 100 },
] as const;

export const SUBSCRIPTION_PRICES = {
  reporter: { monthly: 300, yearly: 3000 },
  channel: { monthly: 100, yearly: 1100 },
  paid: { monthly: 0, yearly: 560 },
} as const;

export type UserRole = "free" | "paid" | "reporter" | "bureau" | "state_bureau" | "admin" | "channel";

// Referral payout structure
export const REFERRAL_PAYOUTS = {
  // When a new reporter is referred
  reporter_signup: {
    referred_by_reporter: { referrer: 50, bureau: 100, state_bureau: 150 },
    referred_by_bureau: { referrer: 150, state_bureau: 150 },
    referred_by_state_bureau: { referrer: 300 },
  },
  // When a supporter is created via referral
  supporter_signup: { referrer: 150 },
} as const;

// Ad boost pricing
export const AD_BOOST_PRICE = 560;
export const AD_BOOST_COMMISSIONS = {
  reporter_upload: { bureau: 100, state_bureau: 150 },
  bureau_upload: { uploader: 100, state_bureau: 150 },
  state_bureau_upload: { uploader: 250 },
} as const;

// Role display labels
export const ROLE_LABELS: Record<string, string> = {
  free: "Free User",
  paid: "Supporter",
  reporter: "Reporter",
  bureau: "Bureau Chief",
  state_bureau: "State Bureau Chief",
  admin: "Admin",
  channel: "Channel",
};
