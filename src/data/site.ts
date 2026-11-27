/**
 * All of the site's content lives here.
 * Anything marked `TODO(content)` is a placeholder Sudhakar will replace later.
 */

export const site = {
  name: 'Sudhakar M',
  firstName: 'Sudhakar',
  role: 'Software Developer',
  description:
    'Sudhakar M — Software Developer in Chennai building mobile apps, web apps and interfaces with React Native, Flutter, React and Node.js.',
  /** fallback address; on Vercel the real one comes from the project (see astro.config.mjs) */
  url: 'https://sudhakar-portfolio.vercel.app',
  location: 'Chennai, Tamil Nadu',
  timeZone: 'Asia/Kolkata',
  status: 'Open to new opportunities',
  reach: 'Chennai, India · Remote',
  email: 'm.sudha23ss@gmail.com',
  phone: '+91 91592 13595',
  phoneHref: 'tel:+919159213595',
  /** TODO(content): date of birth as 'YYYY-MM-DD'; the ability card works out the age from it (shows "—" until set) */
  birthDate: '2004-12-03',
  /** shown on the ability card */
  experience: '1.5 yrs',
  /** the résumé PDF in public/ (the navbar, the footer and the ability card download it) */
  resume: '/Sudhakar2026.pdf',
  socials: {
    linkedin: 'https://www.linkedin.com/in/sudhakar-m23',
    github: 'https://github.com/sudha2307',
    instagram: 'https://www.instagram.com/_sudha_.exe/',
  },
  /** Web3Forms access key: public by design (it can only deliver to the owner's inbox) */
  web3formsKey: 'a898fe8e-1a58-44c5-848b-066ec9570baa',
  /** words the hero's flip calendar cycles through */
  roles: ['Software Developer', 'Mobile App Developer', 'Web Developer', 'UI/UX Designer'],
} as const;

export type Door = {
  slug: string;
  label: string; // on the brass plate
  title: string; // service name
  tagline: string;
  /** the room page's opening paragraph */
  intro: string;
  /** how its projects are shown: on an iPhone or on a monitor */
  device: 'phone' | 'monitor';
  points: string[];
  color: string;
  colorDark: string;
};

export const doors: Door[] = [
  {
    slug: 'web-developer',
    label: 'Web Developer',
    title: 'Web Development',
    tagline: 'Fast, responsive websites from first sketch to launch',
    intro: 'Websites designed and built end to end: responsive layouts, fast pages and clean code, from the first wireframe to a live, search-friendly site.',
    device: 'monitor',
    points: [
      'Responsive, mobile-first builds',
      'React & Next.js front-ends',
      'Node.js & Express back-ends',
      'SEO & performance tuning',
      'Deployment & ongoing support',
    ],
    color: '#22304a',
    colorDark: '#1c2840',
  },
  {
    slug: 'mobile-app-developer',
    label: 'Mobile App Developer',
    title: 'Mobile App Development',
    tagline: 'Cross-platform apps, from the first idea to the store',
    intro: 'Android and iOS apps built with React Native, Expo and Flutter: from the first screen and the API behind it to a published listing on the Play Store and App Store.',
    device: 'phone',
    points: [
      'React Native, Expo & Flutter',
      'REST APIs & JWT authentication',
      'Razorpay payments & push notifications',
      'Firebase & real-time features',
      'Play Store & App Store publishing',
    ],
    color: '#4a3540',
    colorDark: '#3f2d37',
  },
  /* UI/UX Design: switched off for now (its door, footer link, navbar link and page). To bring it back, uncomment
     this, the 'UI/UX Design' item in `nav` below, and rename src/pages/ui-ux-designer/_index.astro to index.astro.
  {
    slug: 'ui-ux-designer',
    label: 'UI/UX Designer',
    title: 'UI/UX Design',
    tagline: 'Research first, pixels second',
    intro: 'Interfaces designed around real workflows: research and user flows first, then wireframes, high-fidelity screens in Figma and prototypes you can click through.',
    device: 'monitor',
    points: [
      'User & business needs analysis',
      'Information architecture & flows',
      'Wireframes & high-fidelity UI',
      'Design systems in Figma',
      'Interactive prototypes',
    ],
    color: '#7a8670',
    colorDark: '#66705d',
  },
  */
];

export type Skill = { name: string; icon: string; note: string };

/**
 * The skills keyboard: one row per group. `icon` is a Simple Icons slug (simple-icons package), or
 * `custom:<name>` for one drawn in Skills.astro;
 * `note` is what the keyboard's display types out when the key is pressed.
 */
export const skillRows: { label: string; keys: Skill[] }[] = [
  {
    label: 'Mobile app development',
    keys: [
      { name: 'React Native', icon: 'react', note: '3+ apps shipped to the Play Store and App Store' },
      { name: 'Expo', icon: 'expo', note: 'Fast cross-platform builds and OTA updates' },
      { name: 'EAS Build', icon: 'expo', note: 'Cloud builds and store submissions' },
      { name: 'Flutter', icon: 'flutter', note: 'Sadakath Hubify, and an internship at Cognifyz' },
    ],
  },
  {
    label: 'Web development',
    keys: [
      { name: 'React', icon: 'react', note: 'HRMS, CRM and ERP front-ends at FuelDigi' },
      { name: 'Next.js', icon: 'nextdotjs', note: 'Fast, search-friendly websites' },
      { name: 'Tailwind CSS', icon: 'tailwindcss', note: 'Clean, consistent UI at speed' },
      { name: 'GSAP', icon: 'gsap', note: 'Timelines and scroll-driven motion' },
    ],
  },
  {
    label: 'Backend & Database',
    keys: [
      { name: 'Express', icon: 'express', note: 'REST APIs with JWT auth and role-based access' },
      { name: 'MongoDB', icon: 'mongodb', note: 'Data for HR, payroll and CRM products' },
      { name: 'PostgreSQL', icon: 'postgresql', note: 'Relational data done properly' },
      { name: '.NET', icon: 'dotnet', note: 'Business back-ends and services' },
    ],
  },
  {
    label: 'Languages',
    keys: [
      { name: 'TypeScript', icon: 'typescript', note: 'Typed, safer JavaScript everywhere' },
      { name: 'JavaScript', icon: 'javascript', note: 'Front to back, every day' },
      { name: 'Python', icon: 'python', note: 'Flask APIs and scraping (Hubify)' },
      { name: 'Java / C++', icon: 'custom:oop', note: 'Object-oriented programming: classes, algorithms and logic' },
    ],
  },
  {
    label: 'Tools',
    keys: [
      { name: 'Figma', icon: 'figma', note: 'Wireframes, UI and clickable prototypes' },
      { name: 'Hostinger', icon: 'hostinger', note: 'Hosting and domains for client websites' },
      { name: 'Vercel', icon: 'vercel', note: 'Deploys for Next.js and Astro sites, like this one' },
      { name: 'Firebase', icon: 'firebase', note: 'Auth, Firestore and push notifications for apps' },
    ],
  },
];

export type Chapter = {
  when: string;
  year: number;
  title: string;
  org: string;
  points: string[];
};

/** newest first, like the reference */
export const timeline: Chapter[] = [
  {
    when: 'Nov 2025 — Now',
    year: 2026,
    title: 'Software Developer',
    org: 'FuelDigi Marketing Pvt Ltd · Chennai',
    points: [
      'Building enterprise products: HRMS & Payroll, CRM, ERP and email marketing software with React, Node.js, Express and MongoDB.',
      'Shipped 3+ cross-platform apps to the Play Store and App Store with React Native, Expo and Flutter.',
    ],
  },
  {
    when: 'Jul 2025 — Oct 2025',
    year: 2025,
    title: 'Web Developer Intern',
    org: 'FuelDigi Marketing Pvt Ltd · Chennai',
    points: [
      'Built a Leads CRM that pulls leads straight in from Meta ads, so the team can follow up faster and convert more of them into business.',
      'Created a website for a spa business that showcases its services and packages, with payment integration for booking them online.',
    ],
  },
  {
    when: 'Dec 2024 — Mar 2025',
    year: 2024,
    title: 'Flutter Developer Intern',
    org: 'Cognifyz Technologies · Chennai',
    points: [
      'Built Flutter screens and features end to end, from UI to API integration.',
      'Learned to ship in a real team: reviews, Git workflows and deadlines.',
    ],
  },
  {
    when: '2022 — 2025',
    year: 2022,
    title: 'B.Sc. Information Technology',
    org: 'Sadakathullah Appa College · Tirunelveli',
    points: [
      'Graduated with a CGPA of 7.71. Final-year project: Sadakath Hubify, a mobile app that helps students across the college track attendance, results, notes and schedules.',
      'Took part in many technical competitions, from paper presentations and web design to debugging, winning prizes and earning certifications along the way.',
    ],
  },
];

export type Project = {
  title: string;
  meta: string;
  sub: string;
  /** paragraphs separated by a blank line (\n\n); [words](https://…) becomes a link */
  desc: string;
  tags: string[];
  /** tech stack, shown as "Built with" */
  stack?: string[];
  /** app-store cards (mobile apps): the numbers on the front, the listing on the back; url adds an Install / Get button */
  stores?: { platform: 'android' | 'ios'; img: string; downloads: string; rating: string; url?: string }[];
  note: string;
  link?: string;
  /**
   * TODO(content): real media. Until it's set, the mockup shows a designed placeholder screen.
   *  - video:  a screen recording (mp4), with an optional poster image
   *  - shot:   a full-length website screenshot; it scrolls on the monitor as you scroll the page
   *  - pages:  several full-length screenshots (pages of the site), switched with ‹ › buttons on the screen;
   *            the one showing scrolls with the page like `shot`. On a phone: app screens, switched with ‹ ›
   *  - shots:  screen-sized screenshots (16:8.34); the monitor shows them as a slideshow
   *  - icon:   the app's icon (mobile apps)
   *  - screenBg: the colour behind the phone's status bar, matched to the app's header (app screens are cropped below it)
   *  - statusDark: dark status-bar text, for apps with a light header
   */
  media?: { video?: string; poster?: string; shot?: string; pages?: { src: string; name: string }[]; shots?: string[]; icon?: string; screenBg?: string; statusDark?: boolean };
};

export const projects: Record<string, Project[]> = {
  'web-developer': [
    {
      title: 'Varudhini Constructions',
      meta: 'Constructions Website · Developed under Fueldigi Marketing Pvt Ltd',
      sub: 'An interactive construction website with 3D architecture',
      desc:
        'Developed a modern, visually engaging website for Varudhini Constructions, showcasing residential and commercial construction projects through an immersive digital experience. Designed an attractive, user-friendly interface with interactive 3D architectural structures, smooth scrolling animations and dynamic visual elements that highlight the company’s construction services, projects and expertise.\n\n' +
        'Implemented advanced animations and interactive experiences with Next.js, Three.js, GSAP and Framer Motion: smooth transitions, scroll-triggered animations and immersive 3D building visualisations. Focused on responsive design, performance optimisation and intuitive navigation, delivering a premium web experience that showcases construction projects and strengthens the client’s digital presence.',
      tags: ['GSAP', 'Framer Motion', '3D visualisation', 'Scroll animations', 'Interactive UI'],
      stack: ['Next.js', 'React.js', 'JavaScript', 'Three.js'],
      note: '',
      media: {
        pages: [
          { src: '/work/varudhini/home.webp', name: 'Home' },
          { src: '/work/varudhini/about.webp', name: 'About' },
          { src: '/work/varudhini/commercial.webp', name: 'Commercial construction' },
          { src: '/work/varudhini/projects.webp', name: 'Projects' },
        ],
      },
      link: '#', // TODO(content): the live site's address
    },
    {
      title: 'CMS Business Finance',
      meta: 'Finance Website · Developed under Fueldigi Marketing Pvt Ltd',
      sub: 'A finance website built to win enquiries',
      desc:
        'Developed a complete, responsive and user-friendly financial services website for CMS Business Finance, showcasing their business loans, cheque-based finance, private finance, machinery loans and other financial solutions. Designed structured service pages, business information, enquiry forms and lead-generation workflows to help potential customers explore services and connect with the finance team.\n\n' +
        'Implemented SEO optimisation, a search-engine-friendly content structure, website performance improvements and Google Analytics integration for traffic monitoring and visitor insights. Focused on online visibility, user experience and lead generation, helping the business attract potential borrowers, generate enquiries and strengthen its digital presence.',
      tags: ['SEO', 'Lead generation', 'Google Analytics'],
      stack: ['Next.js', 'Tailwind CSS', 'Framer Motion', 'TypeScript'],
      note: '',
      media: {
        pages: [
          { src: '/work/cms/home.webp', name: 'Home' },
          { src: '/work/cms/business-loan.webp', name: 'Business loan in Chennai' },
          { src: '/work/cms/private-loan-blog.webp', name: 'Private loan tips (blog)' },
        ],
      },
      link: 'https://www.cmsbusinessfinance.com/',
    },
    {
      title: 'River Salon & Day Spa',
      meta: 'Wellness Website · Developed under Fueldigi Marketing Pvt Ltd',
      sub: 'A spa website with online booking and payments',
      desc:
        'Developed a responsive, user-friendly website for River Salon & Day Spa, featuring spa services, treatment packages, branch locations, galleries and appointment booking. Designed with a focus on intuitive navigation, mobile responsiveness and SEO: keyword-focused content, on-page SEO and SEO auditing to improve search visibility.\n\n' +
        'Integrated secure online payments with Razorpay, backed by an Express.js server, so customers can book spa services and pay online. The site gives customers a smoother booking experience while helping the business strengthen its digital presence, attract new customers and streamline appointments.',
      tags: ['SEO', 'Payment integration', 'User friendly'],
      stack: ['Next.js', 'React', 'Express.js', 'JavaScript', 'MongoDB', 'Tailwind CSS', 'REST APIs', 'Tawk.to'],
      note: '',
      media: {
        /* full-page captures of the site: they scroll on the monitor as you scroll the page, ‹ › switches between them */
        pages: [
          { src: '/work/riverdayspa/full-page.webp', name: 'Home' },
          { src: '/work/riverdayspa/book-appointment.webp', name: 'Book an appointment' },
          { src: '/work/riverdayspa/body-massage-egmore.webp', name: 'Body massage, Chennai Egmore' },
        ],
        // the screen-sized screenshots, as a slideshow (switched off for now; to bring them back, use these instead of shot)
        // shots: [
        //   '/work/riverdayspa/01-home.webp',
        //   '/work/riverdayspa/02-services.webp',
        //   '/work/riverdayspa/03-massage-centres.webp',
        //   '/work/riverdayspa/04-services-menu.webp',
        //   '/work/riverdayspa/05-locations.webp',
        // ],
      },
      link: 'https://riverdayspa.com',
    },
  ],
  'mobile-app-developer': [
    {
      title: 'Fueldigi HRMS & Payroll',
      meta: 'Developed under Fueldigi Marketing',
      sub: 'Attendance, leave and payroll in your pocket',
      desc:
        'Developed a comprehensive cross-platform HRMS & Payroll application using React Native and Expo, integrated with a centralised Express.js backend and MongoDB database shared with the [HRMS web platform](https://hrms.fueldigi.in/). The app provides employee self-service, attendance tracking, GPS-based location verification, dynamic QR attendance, biometric device integration, leave management, shift scheduling, holiday management and role-based access control.\n\n' +
        'Implemented advanced payroll and salary workflows, including automated salary calculations, salary revisions, multi-level approvals, payslip generation, attendance-linked payroll processing and employee salary history. Integrated push notifications, real-time data sync between mobile and web, and secure authentication, delivering one HR experience for employees, HR teams and administrators across Android, iOS and the web.',
      tags: ['Biometric integration', 'GPS attendance', 'Payroll automation', 'Android & iOS deployment'],
      stack: ['React Native', 'Expo', 'Express.js', 'MongoDB'],
      stores: [
        { platform: 'android', img: '/work/hrms/store-android.webp', downloads: '100+', rating: '4.8', url: 'https://play.google.com/store/apps/details?id=com.fdm2025.attendancehrsystem' },
        { platform: 'ios', img: '/work/hrms/store-ios.webp', downloads: '50+', rating: '4.0', url: 'https://apps.apple.com/in/app/fueldigi-hrms-payroll/id6765691587' },
      ],
      note: '',
      media: {
        icon: '/work/hrms/icon.webp',
        screenBg: '#970e2f',
        pages: [
          { src: '/work/hrms/dashboard.webp', name: 'Dashboard' },
          { src: '/work/hrms/attendance.webp', name: 'Attendance' },
          { src: '/work/hrms/super-admin.webp', name: 'Super admin' },
          { src: '/work/hrms/salary.webp', name: 'Salary' },
        ],
      },
    },
    {
      title: 'River Salon & Spa Booking',
      meta: 'Developed under Fueldigi Marketing',
      sub: 'A spa service booking app: discover, book and pay',
      desc:
        'Developed a comprehensive cross-platform spa booking application using React Native, giving customers a seamless service discovery and appointment booking experience. The app includes categorised spa services, treatment packages, memberships, a shopping cart, user profiles, favourites, product and service sharing, and branch discovery. A location-based branch finder identifies nearby spa branches from the customer’s current location, making it easy to discover and book services at their preferred branch.\n\n' +
        'Integrated the Razorpay payment gateway for secure online payments, so customers can book appointments and confirm reservations directly in the app. Implemented automated booking confirmation workflows, backend payment verification and email notifications to the relevant branch administrators after successful payments. Focused on a user-friendly mobile experience with seamless navigation, reliable API integrations and efficient booking and payment flows.',
      tags: ['Razorpay payment integration', 'Location-based branch finder', 'Appointment booking & cart', 'REST API & backend integration'],
      stack: ['React Native', 'Expo', 'Express.js', 'MongoDB'],
      stores: [
        { platform: 'android', img: '/work/rds-app/store-android.webp', downloads: '500+', rating: '4.5', url: 'https://play.google.com/store/apps/details?id=com.riverdayspa.booking' },
        { platform: 'ios', img: '/work/rds-app/store-ios.webp', downloads: '100+', rating: '4.2', url: 'https://apps.apple.com/in/app/river-salon-spa-booking/id6761760106' },
      ],
      note: '',
      media: {
        icon: '/work/rds-app/icon.webp',
        screenBg: '#f8faf9',
        statusDark: true,
        pages: [
          { src: '/work/rds-app/home.webp', name: 'Home' },
          { src: '/work/rds-app/categories.webp', name: 'Categories' },
          { src: '/work/rds-app/product-detail.webp', name: 'Gift card' },
          { src: '/work/rds-app/cart.webp', name: 'Cart' },
          { src: '/work/rds-app/profile.webp', name: 'Profile' },
        ],
      },
    },
    {
      title: 'Sadakath Hubify',
      meta: 'College final-year project',
      sub: 'An AI-powered personal assistant for students: “Learn, Collaborate, Achieve”',
      desc:
        'My college final-year project: an AI-powered mobile app that helps college students manage their academic journey in one place. Students check live attendance and internal and semester results (scraped securely from the college portal by a Flask backend), organise and share notes by department, class and semester, follow department-wise timetables and an academic calendar with leave and event markers, and get real-time alerts for announcements and events.\n\n' +
        'Built for colleges where academic data is scattered across portals and offline records. Firebase Authentication gives every student a secure login and a personalised dashboard, an OpenAI-powered chatbot helps with academic questions, reminders and FAQs, and a CGPA calculator turns semester scores into a live CGPA.',
      tags: ['AI chatbot', 'Live attendance & results', 'Notes organiser', 'CGPA calculator'],
      stack: ['Flutter', 'Flask (Python)', 'Firebase Auth', 'Firestore', 'OpenAI API', 'Figma'],
      note: '',
      media: {
        icon: '/work/hubify/icon.webp',
        screenBg: '#000000',
        pages: [
          { src: '/work/hubify/splash.webp', name: 'Splash' },
          { src: '/work/hubify/login.webp', name: 'Login' },
          { src: '/work/hubify/home.webp', name: 'Home' },
          { src: '/work/hubify/notes.webp', name: 'Notes' },
        ],
      },
    },
  ],
  'ui-ux-designer': [
    {
      title: 'CRM Dashboard',
      meta: 'UI/UX · SaaS',
      sub: 'Leads, pipeline and follow-ups at a glance',
      desc: 'A dashboard that turns a busy sales pipeline into something calm: lead stages, follow-up reminders and team performance, designed around the questions a sales manager asks every morning.',
      tags: ['Dashboard', 'Design system', 'Figma'],
      note: 'Placeholder — designs coming soon',
      link: '#', // TODO(content)
    },
    {
      title: 'HRMS Application',
      meta: 'UI/UX · Enterprise',
      sub: 'HR workflows that don’t feel like paperwork',
      desc: 'Employee records, attendance, leave and payroll flows redesigned for clarity, with consistent components across web and mobile and clear states for every approval.',
      tags: ['User flows', 'Wireframes', 'Prototype'],
      note: 'Placeholder — designs coming soon',
      link: '#', // TODO(content)
    },
  ],
};

export const nav = [
  { label: 'Home', go: 'home' },
  { label: 'Web Development', door: 0 },
  { label: 'Mobile Apps', door: 1 },
  // { label: 'UI/UX Design', door: 2 }, // switched off for now, with its door (see `doors`)
  { label: 'Skills', go: 'skills' },
  { label: 'My story', go: 'about' },
  { label: 'Contact', contact: true },
] as const;

export type Certification = {
  slug: string; // image files: /certs/{slug}-sm.webp (wall) and /certs/{slug}.webp (viewer)
  title: string;
  issuer: string;
  date: string;
  category: 'Development' | 'Design' | 'Security & networking' | 'Experience';
  detail: string;
  verify?: string;
  w: number; // full image size
  h: number;
};

/** the certificates wall, in the order they hang */
export const certifications: Certification[] = [
  {
    slug: 'meta-advanced-react', title: 'Advanced React', issuer: 'Meta · Coursera', date: '2024',
    category: 'Development', detail: 'An online course authorised by Meta and offered through Coursera.',
    w: 370, h: 283,
  },
  {
    slug: 'simplilearn-flutter', title: 'Introduction to Flutter', issuer: 'Simplilearn SkillUp', date: '25 Jul 2024',
    category: 'Development', detail: 'Building cross-platform apps with Flutter and Dart.',
    w: 603, h: 420,
  },
  {
    slug: 'guvi-figma', title: 'Mastering Figma: Beginner to Expert UI/UX Design', issuer: 'GUVI', date: '11 Feb 2024',
    category: 'Design', detail: 'UI/UX design in Figma, from first wireframes to expert prototyping.',
    verify: 'https://www.guvi.in/certificate?id=708X13P7t6BHI40v5U',
    w: 800, h: 533,
  },
  {
    slug: 'infosys-python', title: 'Young Python Professional', issuer: 'Infosys Springboard', date: '6 Jan 2024',
    category: 'Development', detail: 'Program completion certificate from Infosys Springboard.',
    w: 923, h: 647,
  },
  {
    slug: 'freecodecamp-javascript', title: 'JavaScript Algorithms and Data Structures', issuer: 'freeCodeCamp', date: '15 Apr 2023',
    category: 'Development', detail: 'Developer certification representing roughly 300 hours of work.',
    w: 529, h: 334,
  },
  {
    slug: 'nptel-ethical-hacking', title: 'Ethical Hacking · Elite', issuer: 'NPTEL · IIT Kharagpur', date: 'Jul – Oct 2023',
    category: 'Security & networking', detail: 'A 12-week course funded by the Ministry of Education, completed with Elite certification.',
    w: 1056, h: 756,
  },
  {
    slug: 'cisco-networking', title: 'Networking Basics', issuer: 'Cisco Networking Academy', date: '17 Dec 2023',
    category: 'Security & networking', detail: 'Network types, Ethernet, IPv4 and IPv6 addressing, routing and troubleshooting.',
    w: 1050, h: 798,
  },
  {
    slug: 'ineuron-java-internship', title: 'Java Internship: Banking Application', issuer: 'iNeuron Intelligence', date: 'Dec 2023 – Jan 2024',
    category: 'Experience', detail: 'Built a console-based banking application in Java, end to end and on time.',
    w: 534, h: 686,
  },
  {
    slug: 'guvi-pygame', title: 'Game Development using PyGame', issuer: 'GUVI', date: '13 Jan 2024',
    category: 'Development', detail: 'Building 2D games in Python with PyGame.',
    verify: 'https://www.guvi.in/certificate?id=K5rT91b00H157mj514',
    w: 1350, h: 900,
  },
];

/** the certificate showcase: three shelves of three, scrolled through one at a time (slugs from `certifications`) */
export const certShelves: { label: string; slugs: string[] }[] = [
  { label: 'Development', slugs: ['meta-advanced-react', 'simplilearn-flutter', 'freecodecamp-javascript'] },
  { label: 'Python & design', slugs: ['infosys-python', 'guvi-pygame', 'guvi-figma'] },
  { label: 'Security, networking & experience', slugs: ['nptel-ethical-hacking', 'cisco-networking', 'ineuron-java-internship'] },
];
