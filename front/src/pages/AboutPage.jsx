import { useState, useEffect, useRef } from 'react';
import { motion, useScroll, useTransform, useInView, AnimatePresence } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import { SEO } from '../components/common/SEO';
import { variants as motionVariants, defaultViewportSettings, earlyViewportSettings } from '../utils';
import { Link } from 'react-router-dom';
import {
  ExternalLink,
  Award,
  Database,
  BrainCircuit,
  Cloud,
  Layers,
  Library,
  Bot,
  Blocks,
  FlaskConical,
  Waypoints,
  TextSearch,
  Puzzle,
  Workflow,
  KeyRound,
  Activity,
  SlidersHorizontal,
  DraftingCompass,
  ShieldCheck,
  Repeat,
  Sigma,
  SquareFunction
} from 'lucide-react';
import { HoverMotion } from '../components/layout';
import { OptimizedImage } from '../components/ui';
import { STRAP_LINE } from '../data/brand';

// Animation variants
const fadeInUp = motionVariants.fadeInUp();
const fadeInRight = motionVariants.fadeInRight();
const fadeInLeft = motionVariants.fadeInLeft();
const staggerContainer = motionVariants.stagger();

// Skill component — editorial: clean list line, no pill/border/bg.
const SkillItem = ({ name, icon: Icon }) => {
  return (
    <div className="flex items-center gap-3 py-2">
      <Icon className="w-4 h-4 text-cyan-700 dark:text-brand-accent flex-shrink-0" />
      <span className="text-sm text-gray-700 dark:text-brand-fg-muted">{name}</span>
    </div>
  );
};

// Logos come in very different shapes, from a 12:1 wordmark to a 1:1 crest.
// Equal boxes make crests look small; equal areas make wordmarks look big.
// In between: height falls off gently with the aspect ratio
// (height = base / aspect^0.35), width follows, and a width cap stops the
// longest wordmarks. Every logo sits centred in a slot of the same size, so
// the column reads as one even row of marks.
const LogoMark = ({ src, alt, base = 44, maxW = 132, slot = 'sm:w-44 sm:justify-center' }) => {
  const imgRef = useRef(null);
  const [size, setSize] = useState(null);
  const fit = (img) => {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) return;
    const aspect = w / h;
    let height = base / Math.pow(aspect, 0.35);
    let width = height * aspect;
    if (width > maxW) { width = maxW; height = width / aspect; }
    setSize({ width: Math.round(width), height: Math.round(height) });
  };
  useEffect(() => {
    // A cached image may finish loading before onLoad is attached.
    if (imgRef.current && imgRef.current.complete) fit(imgRef.current);
  }, []);
  const publicUrl = process.env.PUBLIC_URL || '';
  const webp = src.replace(/\.(png|jpe?g)$/i, '.webp');
  return (
    // By day the logo sits flush with the text; at night it needs a white
    // ground, which hugs the logo instead of filling a fixed box.
    <div className={`${slot} flex-shrink-0 flex items-center min-h-[3.5rem]`}>
      <div className="inline-flex bg-white dark:bg-white/95 dark:p-2.5 rounded-sm">
      <picture>
        {webp !== src && <source srcSet={`${publicUrl}${webp}`} type="image/webp" />}
        <img
          ref={imgRef}
          src={`${publicUrl}${src}`}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={(e) => fit(e.currentTarget)}
          style={size || { maxWidth: maxW, maxHeight: base }}
        />
      </picture>
      </div>
    </div>
  );
};

// Experience card component
const ExperienceCard = ({ 
  role, 
  company, 
  period, 
  location, 
  description, 
  responsibilities, 
  skills, 
  logo,
  isExpanded,
  onToggle
}) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "0px" });
  const [localExpanded, setLocalExpanded] = useState(false);
  
  const expanded = isExpanded !== undefined ? isExpanded : localExpanded;
  const toggle = () => {
    if (onToggle) onToggle();
    else setLocalExpanded(!localExpanded);
  };
  
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="py-10 border-b border-gray-200/60 dark:border-white/[0.08] last:border-b-0"
    >
      {/* Phones: logo above, so the role gets the full width. */}
      <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6 mb-4">
        <LogoMark src={`/images/company-logos/${logo}`} alt={`${company} logo`} />

        <div className="min-w-0 flex-1">
          <h3 className="type-section text-2xl text-gray-900 dark:text-brand-fg leading-tight mb-1">{role}</h3>
          <div className="font-mono text-sm tracking-wide text-cyan-700 dark:text-brand-accent mb-1">{company}</div>
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-gray-500 dark:text-brand-fg-muted">
            {period} <span className="mx-1.5 opacity-60">|</span> {location}
          </div>
        </div>
      </div>

      <p className="text-sm sm:text-[15px] text-gray-600 dark:text-brand-fg-muted mb-4 leading-relaxed max-w-2xl">{description}</p>

      {responsibilities && responsibilities.length > 0 && (
        <div className="mb-4">
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="overflow-hidden"
              >
                <h4 className="font-mono text-[11px] uppercase tracking-[0.18em] text-cyan-700 dark:text-brand-accent font-semibold mb-2">What I built</h4>
                <ul className="list-disc list-outside ml-5 space-y-1.5 text-sm sm:text-[15px] text-gray-600 dark:text-brand-fg-muted mb-2 max-w-2xl">
                  {responsibilities.map((item, index) => (
                    <li key={index} className="leading-relaxed pl-1">{item}</li>
                  ))}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
          <button
            onClick={toggle}
            className="text-sm text-cyan-700 dark:text-brand-accent hover:text-cyan-800 dark:hover:text-brand-accent-soft transition-colors duration-200 font-medium cursor-pointer"
          >
            {expanded ? 'Show less \u2191' : 'What I built \u2193'}
          </button>
        </div>
      )}

      {skills && skills.length > 0 && (
        <p className="font-mono text-[10px] tracking-[0.12em] uppercase text-gray-600 dark:text-brand-fg/70 mt-4 leading-relaxed">
          {skills.join(' \u00b7 ')}
        </p>
      )}
    </motion.div>
  );
};

// Education card component
const EducationCard = ({ 
  degree, 
  status,
  institution, 
  period, 
  location, 
  focus, 
  gpa, 
  certificateLink, 
  logo 
}) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "0px" });
  
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="py-8 border-b border-gray-200/60 dark:border-white/[0.08] last:border-b-0"
    >
      {/* Stacked on phones and in the narrow desktop column, side by side between. */}
      <div className="flex flex-col sm:flex-row lg:flex-col sm:items-start gap-4 mb-3">
        <LogoMark src={`/images/institutions/${logo}`} alt={`${institution} logo`} slot="sm:w-44 sm:justify-center lg:w-auto lg:justify-start" />

        <div className="min-w-0 flex-1">
          <h3 className="type-section text-xl text-gray-900 dark:text-brand-fg leading-tight mb-1">
            {degree}
            {status && (
              <span className="ml-2 align-middle font-mono text-[10px] font-normal tracking-[0.12em] uppercase text-cyan-700 dark:text-brand-accent whitespace-nowrap">{status}</span>
            )}
          </h3>
          <div className="font-mono text-sm tracking-wide text-cyan-700 dark:text-brand-accent leading-tight">{institution}</div>
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-gray-500 dark:text-brand-fg-muted mt-1">
            {period} <span className="mx-1 opacity-60">·</span> {location}
          </div>
        </div>
      </div>

      {(focus || gpa) && (
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-gray-600 dark:text-brand-fg/70 mb-3">
          {focus && <span className="whitespace-nowrap">{focus}</span>}
          {focus && gpa && <span className="mx-2 opacity-40">|</span>}
          {gpa && <span className="whitespace-nowrap">GPA {gpa}</span>}
        </p>
      )}

      {certificateLink && (
        <a
          href={certificateLink}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center text-sm text-cyan-700 dark:text-brand-accent hover:text-cyan-800 dark:hover:text-brand-accent-soft hover:underline gap-1 group transition-colors"
        >
          <span>View Certificate</span>
          <ExternalLink size={13} className="transform group-hover:translate-x-1 transition-transform duration-150" />
        </a>
      )}
    </motion.div>
  );
};

// Course/Training card component
const CourseCard = ({ 
  title, 
  provider, 
  date, 
  duration,
  description, 
  certificateLink, 
  certificateId,
  topics,
  logo 
}) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "0px" });
  
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="py-6 h-full flex flex-col"
    >
      <div className="flex items-start gap-4 mb-3">
        <LogoMark
          src={`/images/institutions/${logo}`}
          alt={`${provider} logo`}
          base={34}
          maxW={96}
          slot="w-28 justify-center"
        />

        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-base tracking-tight text-gray-900 dark:text-brand-fg leading-snug">{title}</h3>
          <div className="font-mono text-sm tracking-wide text-cyan-700 dark:text-brand-accent mt-0.5">{provider}</div>
        </div>
      </div>

      <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-gray-500 dark:text-brand-fg-muted mb-3">
        {date}{duration && <> <span className="mx-1 opacity-60">·</span> {duration}</>}
      </p>

      {certificateLink && (
        <div className="mt-auto pt-2">
          <a
            href={certificateLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center text-cyan-700 dark:text-brand-accent hover:text-cyan-800 dark:hover:text-brand-accent-soft text-sm hover:underline gap-1 group transition-colors"
          >
            <span>Verify Certificate</span>
            <ExternalLink size={12} className="transform group-hover:translate-x-1 transition-transform duration-150" />
          </a>
        </div>
      )}
    </motion.div>
  );
};

export default function AboutPage() {
  const [bioExpanded, setBioExpanded] = useState(false);
  const [expandedExperienceId, setExpandedExperienceId] = useState(null);
  const { scrollY } = useScroll();
  const heroRef = useRef(null);
  const isHeroInView = useInView(heroRef);
  
  // Transform values based on scroll position
  const heroOpacity = useTransform(scrollY, [260, 800], [1, 0.98]);
  const heroScale = useTransform(scrollY, [260, 800], [1, 0.995]);
  
// Experience data
const experiences = [
  {
    role: "Knowledge Data Engineer",
    company: "Davivienda",
    period: "April 2026 - Present",
    location: "Bogotá, Colombia (Hybrid)",
    description:
      "Banking. I lead the knowledge engineering cell in the bank-wide AI platform team.",
    responsibilities: [
      "Built the governed platform that connects agents to the bank's knowledge and data, with traceable sources and access limited to what each user may see. Raised the share of evaluation questions with the right source in the top five results from 86% to 95%.",
      "Built a conversational BI platform that lets people query the bank's data in plain language, and expanded the semantic layer behind it from 1 to 12 business domains.",
      "Took an agentic system for fraud claims to production, the first on the bank's shared agent framework, integrated with its private network, AI gateway, identity and monitoring."
    ],
    skills: ["Agentic Systems", "Context Engineering", "Evaluation", "Knowledge Graphs", "Semantic Layer", "GCP"],
    logo: "davivienda-logo.png"
  },
  {
    role: "AI Engineer",
    company: "Falabella",
    period: "November 2025 - March 2026",
    location: "Bogotá, Colombia (Hybrid)",
    description:
      "Retail. Machine learning for the logistics of a distribution center with about 4.6 million products.",
    responsibilities: [
      "Built demand forecasting and pre-pack allocation models that reduced lead times across the distribution network.",
      "Developed a workforce planning model, integrated with a multi-agent reinforcement learning environment, that recommends how many people each area needs and when.",
      "Automated the capture of custody-transfer documents with OCR, and deployed real-time anomaly detection that alerts logistics teams to operational risks."
    ],
    skills: ["Demand Forecasting", "Reinforcement Learning", "Optimization", "Anomaly Detection", "Document AI", "GCP"],
    logo: "falabella-logo.png"
  },
  {
    role: "LLM/ML Specialist",
    company: "GenomAI",
    period: "June 2025 - December 2025",
    location: "Danville, USA (Remote)",
    description:
      "Healthcare startup in the United States. AI that supports clinical decisions.",
    responsibilities: [
      "Built a clinical decision support system that combines retrieval of medical evidence with fine-tuned language models to give recommendations in real time.",
      "Processed multimodal medical data under HIPAA privacy requirements, and automated the deployment of services with sub-second response requirements."
    ],
    skills: ["LLM Fine-Tuning", "Retrieval", "Multimodal Data", "Privacy & Compliance"],
    logo: "genomai-logo.png"
  },
  {
    role: "Research Associate, Machine Learning",
    company: "Harvard University",
    period: "September 2022 - July 2025",
    location: "Boston, USA (Remote)",
    description:
      "Research at Harvard Business School, including the Digital Reskilling Lab, on how companies organize knowledge, retrain their people and adopt new technology.",
    responsibilities: [
      "Built machine learning pipelines (clustering, XGBoost, NLP) over large organizational datasets. The findings on organizational learning informed reskilling recommendations.",
      "Developed mathematical models, with formal proofs, of how automation changes the way a firm organizes its knowledge.",
      "Modeled labor specialization, incentives and pricing between competing firms, and solved the resulting optimization problems with numerical simulations.",
      "Developed the data processing for large-scale simulations of organizations, with validation and automated tests that kept the results reproducible.",
      "Automated research workflows, from raw data to the analysis the team worked with."
    ],
    skills: ["Machine Learning", "Mathematical Modeling", "Optimization", "Numerical Simulation", "Organizational Economics"],
    logo: "harvard-logo.png"
  },
  {
    role: "Data Scientist",
    company: "Ipsos",
    period: "February 2024 - January 2025",
    location: "Bogotá, Colombia (Hybrid)",
    description:
      "Market research. Part-time, alongside Harvard.",
    responsibilities: [
      "Created TextInsight, a Python library that analyzes text with language models. It cut the creative team's processing time from hours to minutes and earned the Total Ops Star Employee award for Latin America.",
      "Built geospatial analysis and segmentation applications on Google Cloud, and automated manual reporting."
    ],
    skills: ["NLP", "Geospatial Analysis", "Segmentation", "GCP"],
    logo: "ipsos-logo.png"
  }
];

  
  // Education data
  const education = [
    {
      degree: "M.Sc. in Artificial Intelligence",
      status: "In progress",
      institution: "Universidad de los Andes",
      period: "Jan 2026 - Nov 2027",
      location: "Bogotá",
      focus: "NLP & Agentic AI",
      gpa: "4.96/5.0",
      logo: "uniandes-logo.png"
    },
    {
      degree: "B.Sc. in Computer Science",
      institution: "Universidad Nacional de Colombia",
      period: "Feb 2019 - Nov 2023",
      location: "Bogotá",
      focus: "Machine Learning",
      gpa: "4.7/5.0",
      certificateLink: "https://drive.google.com/file/d/1bp6QKeEqpOeCBIBKsst0IwQpr48nmjoi/view?usp=sharing",
      logo: "unal-logo.png"
    },
    {
      degree: "B.Sc. in Mathematics",
      institution: "Universidad Nacional de Colombia",
      period: "Feb 2018 - Jun 2022",
      location: "Bogotá",
      focus: "Applied Mathematics",
      gpa: "4.7/5.0",
      certificateLink: "https://drive.google.com/file/d/1RW4Q3Kca8rfMUJpejdwlmtTTiA5YgYwU/view?usp=sharing",
      logo: "unal-logo.png"
    }
  ];
  
  // Courses/Training data
const courses = [
  {
    title: "Deep Learning Specialization",
    provider: "DeepLearning.AI",
    date: "January 2026",
    description: "Five-course specialization covering neural networks, hyperparameter tuning, convolutional and recurrent networks, and sequence models for deep learning applications.",
    certificateLink: "https://www.coursera.org/account/accomplishments/specialization/CNQ1BJKHIT2D",
    certificateId: "CNQ1BJKHIT2D",
    topics: ["Deep Learning", "Neural Networks", "CNNs", "RNNs"],
    logo: "deeplearningai-logo.png"
  },
  {
    title: "Machine Learning Specialization",
    provider: "DeepLearning.AI",
    date: "January 2026",
    description: "Three-course specialization covering supervised and unsupervised learning, recommender systems, and reinforcement learning with practical implementations.",
    certificateLink: "https://www.coursera.org/account/accomplishments/specialization/L7YEEUW8IR5X",
    certificateId: "L7YEEUW8IR5X",
    topics: ["Machine Learning", "Supervised Learning", "Unsupervised Learning", "Reinforcement Learning"],
    logo: "deeplearningai-logo.png"
  },
  {
    title: "AI Engineer for Developers Associate",
    provider: "DataCamp",
    date: "July 2025",
    description: "Advanced certification in AI engineering for developers, focusing on large language models and retrieval-augmented generation systems.",
    certificateLink: "https://www.datacamp.com/certificate/AIEDA0019827293059",
    certificateId: "AIEDA0019827293059",
    topics: ["LLM Engineering", "RAG Systems", "AI Development"],
    logo: "datacamp-logo.png"
  },
  {
    title: "Artificial Intelligence Expert Certificate (CAIEC)",
    provider: "Certiprof",
    date: "November 2024",
    description: "Advanced-level certification focusing on artificial intelligence concepts, methodologies, and best practices.",
    certificateLink: "https://www.credly.com/badges/TLZVDQTVTGG-XWHHHQPTQ-RDJFLDLRK",
    certificateId: "TLZVDQTVTGG-XWHHHQPTQ-RDJFLDLRK",
    topics: ["AI", "Neural Networks", "Machine Learning"],
    logo: "certiprof-partner-logo.webp"
  },
  {
    title: "DevOps Certification",
    provider: "Platzi",
    date: "October 2024",
    description: "Program covering Docker, Swarm, GitHub Actions, GitLab, Jenkins, Azure DevOps, and MLOps practices for continuous integration and deployment.",
    certificateLink: "https://platzi.com/p/larajuan/learning-path/8353-cloud-devops/diploma/detalle/",
    certificateId: "cc4cfe8a-d78a-4883-8a75-ca90931151f6",
    topics: ["Docker", "GitHub Actions", "MLOps"],
    logo: "platzi-logo.png"
  },
  {
    title: "Artificial Intelligence Bootcamp",
    provider: "Talento Tech Cymetria",
    date: "May-October 2024",
    duration: "159 hours",
    description: "Intensive training in AI and machine learning, covering core algorithms and deep learning model construction.",
    certificateLink: "https://certificados.talentotech.co/?cert=2518458921#pdf",
    certificateId: "2518458921",
    topics: ["Deep Learning", "Neural Networks", "PyTorch"],
    logo: "cymetria-logo.png"
  }
];
  
  return (
    <>
      <SEO
        title="About · Juan Lara"
        description="Applied AI Engineer. I build governed agentic systems, connected to the platforms, knowledge and data a business runs on."
        canonical="https://juanlara18.github.io/portfolio/about/"
        keywords={[
          'Juan Lara',
          'Applied AI Engineer',
          'AI Engineer',
          'Production AI',
          'RAG',
          'Agentic Architectures',
          'Knowledge Systems',
          'LLM Ops',
          'Knowledge Data Engineer',
          'Davivienda'
        ]}
      />
      <div className="bg-white dark:bg-brand-bg text-gray-900 dark:text-brand-fg min-h-screen">
      
      {/* Hero Section */}
      <div className="pt-8 pb-12 sm:pt-16 sm:pb-20 flex flex-col relative overflow-hidden">
        <motion.section 
          ref={heroRef}
          style={{ opacity: heroOpacity, scale: heroScale }}
          className="relative flex-1 flex items-center justify-center pt-0"
        >
        {/* Background. Editorial. Single canvas, no decorative blobs. */}
        <div className="absolute inset-0 bg-gray-50 dark:bg-brand-bg -z-10"></div>
        
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          <motion.div 
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="flex flex-col md:flex-row items-center md:items-start gap-8 md:gap-12"
          >
            {/* Profile Image — editorial portrait, no frame, with a subtle cyan accent line */}
            <motion.div
              variants={fadeInRight}
              className="w-40 h-52 sm:w-48 sm:h-60 md:w-56 md:h-72 flex-shrink-0 mx-auto md:mx-0 relative group"
            >
              {/* Accent line: thin cyan rule offset bottom-right, peeks out from under the photo */}
              <div
                className="absolute -bottom-2 -right-2 sm:-bottom-3 sm:-right-3 w-full h-full border-b border-r border-cyan-700 dark:border-brand-accent pointer-events-none transition-transform duration-500 group-hover:translate-x-1 group-hover:translate-y-1"
                aria-hidden="true"
              />
              <div className="relative w-full h-full overflow-hidden">
                <OptimizedImage
                  src="/images/Profile.jpeg"
                  alt="Juan Lara"
                  className="object-cover w-full h-full"
                  eager={true}
                />
              </div>
            </motion.div>

            {/* Content Column */}
            <motion.div 
              variants={fadeInRight}
              className="flex-1 text-center md:text-left"
            >
              <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-gray-500 dark:text-brand-fg-muted mb-4">
                About
              </p>

              <h1 className="type-name text-4xl sm:text-5xl md:text-6xl lg:text-7xl mb-3 leading-[1] text-gray-900 dark:text-brand-fg">
                Juan Lara<span className="text-brand-contrast">.</span>
              </h1>

              <h2 className="font-mono text-xs sm:text-sm tracking-[0.05em] text-cyan-700 dark:text-brand-accent mb-6">
                {STRAP_LINE}
              </h2>

              <div className="space-y-4 text-gray-700 dark:text-gray-300 text-base sm:text-lg leading-relaxed">
                {/* The person behind the CV. Achievements live in the cards below, not here. */}
                <p>
                  I trained as a mathematician and a computer scientist, and started out building machine learning for research at <span className="font-semibold text-gray-900 dark:text-brand-fg">Harvard</span>. Since then I have worked in market research, healthcare, logistics and banking.
                </p>
                <p>
                  I lead the knowledge engineering cell at <span className="font-semibold text-gray-900 dark:text-brand-fg">Davivienda</span>, where I build agentic systems that work inside the bank's own platforms, under its rules.
                </p>

                <AnimatePresence>
                  {bioExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3, ease: 'easeInOut' }}
                      className="overflow-hidden space-y-4"
                    >
                      <p className="pt-2">
                        I like problems where almost right is not enough. Mathematics taught me to ask why something works, and I ask the same of the systems I build: what they know, what they are allowed to do, and how I would find out if they were wrong.
                      </p>
                      <p>
                        I am curious, and I learn best by taking things apart. An idea that gets hold of me stays until I can explain it in simple words, and many of them end up in the <Link to="/blog" className="text-cyan-700 dark:text-brand-accent hover:underline">blog</Link>. That is why I went back to university for a master's in artificial intelligence, and why I don't expect to stop learning after it.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  onClick={() => setBioExpanded(!bioExpanded)}
                  className="mt-2 text-sm text-cyan-700 dark:text-brand-accent hover:text-cyan-800 dark:hover:text-brand-accent-soft transition-colors duration-200 font-medium cursor-pointer inline-flex items-center mx-auto md:mx-0"
                >
                  {bioExpanded ? 'Show less \u2191' : 'Read more \u2193'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        </div>
        
        </motion.section>
      </div>
      
      {/* Skills Section — editorial column layout, no boxes */}
      <section className="pt-8 pb-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-[1400px]">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "0px" }}
            variants={staggerContainer}
            className="w-full mx-auto"
          >
            <motion.p
              variants={fadeInUp}
              className="font-mono text-[11px] tracking-[0.18em] uppercase text-gray-500 dark:text-brand-fg-muted mb-2 text-center"
            >
              Stack
            </motion.p>
            <motion.h2
              variants={fadeInUp}
              className="type-section text-2xl sm:text-3xl md:text-4xl text-center text-gray-900 dark:text-brand-fg mb-3"
            >
              Technical proficiency<span className="text-brand-contrast">.</span>
            </motion.h2>
            <motion.p
              variants={fadeInUp}
              className="text-center text-sm mb-12 text-gray-600 dark:text-brand-fg-muted"
            >
              What I build, evaluate, and run.
            </motion.p>

            <motion.div
              variants={fadeInUp}
              className="grid grid-cols-2 gap-x-5 gap-y-8 md:gap-12 lg:grid-cols-4"
            >
              {/* Generative AI & NLP */}
              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-cyan-700 dark:text-brand-accent flex items-center gap-2 mb-3 pb-2.5 border-b border-gray-200 dark:border-brand-border">
                  <Library className="flex-shrink-0" size={18} />
                  Knowledge & Retrieval
                </h3>
                <div className="space-y-1">
                  <SkillItem name="Ontologies & Knowledge Graphs" icon={Waypoints} />
                  <SkillItem name="Semantic Layers" icon={Layers} />
                  <SkillItem name="RAG & GraphRAG" icon={TextSearch} />
                  <SkillItem name="Context Engineering" icon={Puzzle} />
                </div>
              </div>

              {/* ML Engineering & MLOps */}
              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-cyan-700 dark:text-brand-accent flex items-center gap-2 mb-3 pb-2.5 border-b border-gray-200 dark:border-brand-border">
                  <Bot className="flex-shrink-0" size={18} />
                  Agentic Systems
                </h3>
                <div className="space-y-1">
                  <SkillItem name="Agent Architectures" icon={Workflow} />
                  <SkillItem name="Identity & Access for Agents" icon={KeyRound} />
                  <SkillItem name="Evaluation & Observability" icon={Activity} />
                  <SkillItem name="LLM Fine-Tuning" icon={SlidersHorizontal} />
                </div>
              </div>

              {/* Cloud & Data Engineering */}
              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-cyan-700 dark:text-brand-accent flex items-center gap-2 mb-3 pb-2.5 border-b border-gray-200 dark:border-brand-border">
                  <Blocks className="flex-shrink-0" size={18} />
                  Architecture & Platform
                </h3>
                <div className="space-y-1">
                  <SkillItem name="Solution Architecture" icon={DraftingCompass} />
                  <SkillItem name="Cloud AI Platforms (GCP, AWS)" icon={Cloud} />
                  <SkillItem name="Data Foundations for AI" icon={Database} />
                  <SkillItem name="AI Governance & Security" icon={ShieldCheck} />
                </div>
              </div>

              {/* Core ML & Research */}
              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-cyan-700 dark:text-brand-accent flex items-center gap-2 mb-3 pb-2.5 border-b border-gray-200 dark:border-brand-border">
                  <FlaskConical className="flex-shrink-0" size={18} />
                  ML & Research
                </h3>
                <div className="space-y-1">
                  <SkillItem name="Deep Learning" icon={BrainCircuit} />
                  <SkillItem name="Reinforcement Learning" icon={Repeat} />
                  <SkillItem name="Statistical Learning Theory" icon={Sigma} />
                  <SkillItem name="Mathematical Modeling" icon={SquareFunction} />
                </div>
              </div>
            </motion.div>

          </motion.div>
        </div>
      </section>

      
      {/* Unified Professional Section (Grid Layout) — editorial flow */}
      <section className="py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-16">

            {/* Left Column: Experience */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-12">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "0px" }}
                variants={staggerContainer}
              >
                <motion.div variants={fadeInUp} className="mb-4 pb-4 border-b border-gray-200/60 dark:border-white/[0.08]">
                  <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-gray-500 dark:text-brand-fg-muted mb-2">Experience</p>
                  <h2 className="type-section text-2xl sm:text-3xl text-gray-900 dark:text-brand-fg">What I've shipped<span className="text-brand-contrast">.</span></h2>
                </motion.div>

                <div>
                  {experiences.map((exp, index) => (
                    <ExperienceCard
                      key={index}
                      {...exp}
                      isExpanded={expandedExperienceId === index}
                      onToggle={() => setExpandedExperienceId(expandedExperienceId === index ? null : index)}
                    />
                  ))}
                </div>
              </motion.div>
            </div>

            {/* Right Column: Education, Awards, Languages */}
            <div className="lg:col-span-5 xl:col-span-4 space-y-12">

              {/* Education */}
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "0px" }}
                variants={staggerContainer}
              >
                <motion.div variants={fadeInUp} className="mb-4 pb-4 border-b border-gray-200/60 dark:border-white/[0.08]">
                  <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-gray-500 dark:text-brand-fg-muted mb-2">Education</p>
                  <h2 className="type-section text-2xl sm:text-3xl text-gray-900 dark:text-brand-fg">Where I trained<span className="text-brand-contrast">.</span></h2>
                </motion.div>

                <div>
                  {education.map((edu, index) => (
                    <EducationCard key={index} {...edu} />
                  ))}
                </div>
              </motion.div>

              {/* Awards */}
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "0px" }}
                variants={staggerContainer}
              >
                <motion.div variants={fadeInUp} className="mb-4 pb-4 border-b border-gray-200/60 dark:border-white/[0.08]">
                  <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-gray-500 dark:text-brand-fg-muted mb-2">Awards</p>
                  <h2 className="type-section text-2xl sm:text-3xl text-gray-900 dark:text-brand-fg">Recognition<span className="text-brand-contrast">.</span></h2>
                </motion.div>

                <div>
                  <div className="py-6 border-b border-gray-200/60 dark:border-white/[0.08]">
                    <div className="flex items-start gap-3">
                      <Award className="text-cyan-700 dark:text-brand-accent mt-0.5 flex-shrink-0" size={22} />
                      <div className="min-w-0">
                        <h3 className="font-bold text-lg tracking-tight text-gray-900 dark:text-brand-fg leading-tight mb-1">Total Ops Star Employee (LATAM)</h3>
                        <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-cyan-700 dark:text-brand-accent mb-2">Ipsos <span className="opacity-60">·</span> April 2024</div>
                        <p className="text-sm text-gray-600 dark:text-brand-fg-muted leading-relaxed">
                          Awarded for developing TextInsight and its technical impact across LATAM.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="py-6">
                    <div className="flex items-start gap-3">
                      <Award className="text-cyan-700 dark:text-brand-accent mt-0.5 flex-shrink-0" size={22} />
                      <div className="min-w-0">
                        <h3 className="font-bold text-lg tracking-tight text-gray-900 dark:text-brand-fg leading-tight mb-1">Best Averages Scholarship</h3>
                        <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-cyan-700 dark:text-brand-accent mb-2">Universidad Nacional de Colombia <span className="opacity-60">·</span> 2018–2023</div>
                        <p className="text-sm text-gray-600 dark:text-brand-fg-muted leading-relaxed">
                          Awarded 10 consecutive semesters for ranking in the top 15 students.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Languages */}
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "0px" }}
                variants={staggerContainer}
              >
                <motion.div variants={fadeInUp} className="mb-4 pb-4 border-b border-gray-200/60 dark:border-white/[0.08]">
                  <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-gray-500 dark:text-brand-fg-muted mb-2">Profile</p>
                  <h2 className="type-section text-2xl sm:text-3xl text-gray-900 dark:text-brand-fg">Languages<span className="text-brand-contrast">.</span></h2>
                </motion.div>

                <div className="py-4 flex gap-10">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-cyan-700 dark:text-brand-accent mb-1">Spanish</p>
                    <p className="font-sans text-sm text-gray-700 dark:text-brand-fg-muted">Native</p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-cyan-700 dark:text-brand-accent mb-1">English</p>
                    <p className="font-sans text-sm text-gray-700 dark:text-brand-fg-muted">Advanced</p>
                  </div>
                </div>
              </motion.div>

            </div>
          </div>
        </div>
      </section>

      {/* Additional Training Section (Full Width) */}
      <section className="py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "0px" }}
            variants={staggerContainer}
            className="max-w-7xl mx-auto"
          >
            <motion.div variants={fadeInUp} className="mb-10 text-center">
              <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-gray-500 dark:text-brand-fg-muted mb-2">Training</p>
              <h2 className="type-section text-2xl sm:text-3xl text-gray-900 dark:text-brand-fg">Continuing education<span className="text-brand-contrast">.</span></h2>
            </motion.div>
            
            <motion.div 
              variants={fadeInUp}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {courses.map((course, index) => (
                <CourseCard key={index} {...course} />
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>
      
    </div>
    </>
  );
}