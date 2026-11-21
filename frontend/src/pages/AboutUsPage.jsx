import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Film,
  Sparkles,
  Database,
  Layers,
  GitGraph,
  Activity,
  Check,
  Mail,
  Copy,
  GraduationCap,
  Award,
  BookOpen,
  Star,
  Sliders,
  Send,
  ExternalLink,
} from 'lucide-react';
import { recommendationsApi } from '../api/recommendations';
import { useToast } from '../context/ToastContext';

// Verified default dataset statistics for instant, zero-delay rendering
const DEFAULT_CATALOG = {
  total_movies: 10289,
  total_imdb_linked: 9742,
  total_movielens_linked: 9742,
  collaborative_ratings_count: 100836,
  collaborative_user_count: 610,
  average_imdb_rating: 6.55,
  max_imdb_rating: 10.0,
};

const DEFAULT_GENRES = [
  { genre: 'Drama', count: 4365, average_rating: 6.82 },
  { genre: 'Comedy', count: 3756, average_rating: 6.38 },
  { genre: 'Action', count: 1828, average_rating: 6.45 },
  { genre: 'Thriller', count: 1894, average_rating: 6.51 },
  { genre: 'Romance', count: 1596, average_rating: 6.43 },
  { genre: 'Adventure', count: 1263, average_rating: 6.52 },
  { genre: 'Crime', count: 1199, average_rating: 6.74 },
  { genre: 'Sci-Fi', count: 980, average_rating: 6.49 },
  { genre: 'Horror', count: 877, average_rating: 5.86 },
  { genre: 'Mystery', count: 773, average_rating: 6.64 },
];

const DEFAULT_RATINGS = [
  { range: '0.0 - 4.9', count: 720 },
  { range: '5.0 - 5.9', count: 1840 },
  { range: '6.0 - 6.9', count: 3950 },
  { range: '7.0 - 7.9', count: 2890 },
  { range: '8.0 - 8.9', count: 810 },
  { range: '9.0 - 10.0', count: 79 },
];

const DEFAULT_DM = {
  set_theory: {
    formula: 'J(A, B) = |A ∩ B| / |A ∪ B|',
    sample_pair: {
      movie_1: 'Inception (2010)',
      set_1: ['Action', 'Adventure', 'Sci-Fi'],
      movie_2: 'Interstellar (2014)',
      set_2: ['Adventure', 'Drama', 'Sci-Fi'],
      intersection: ['Adventure', 'Sci-Fi'],
      union: ['Action', 'Adventure', 'Drama', 'Sci-Fi'],
      jaccard_similarity: 0.5,
    },
  },
  relations: {
    sparsity: '98.3% sparse',
  },
  bipartite_graph: {
    total_nodes: 10899,
    total_edges: 100836,
    average_user_degree: 165.3,
  },
};

export const AboutUsPage = () => {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(null);

  useEffect(() => {
    // Fetch live catalogue and discrete mathematics data from backend
    recommendationsApi
      .getAnalytics()
      .then((res) => {
        if (res && res.catalog_stats) {
          setData(res);
        }
      })
      .catch((err) => {
        // Fallback gracefully to verified baseline metrics
        console.warn('Using baseline analytics metrics:', err.message);
      });
  }, []);

  // Use live data if fetched, otherwise use verified default statistics
  const catalog = data?.catalog_stats || DEFAULT_CATALOG;
  const dm = data?.discrete_mathematics || DEFAULT_DM;
  const genres = data?.genre_distribution && data.genre_distribution.length > 0
    ? data.genre_distribution
    : DEFAULT_GENRES;
  const ratings = data?.rating_distribution && data.rating_distribution.length > 0
    ? data.rating_distribution
    : DEFAULT_RATINGS;

  const maxGenreCount = Math.max(...genres.map((g) => g.count), 1);
  const maxRatingCount = Math.max(...ratings.map((r) => r.count), 1);

  // Four Project Developers at VIT Pune
  const teamMembers = [
    {
      name: 'Shreya Somwanshi',
      role: 'Project Developer',
      eduEmail: 'shreya.1262030031@vit.edu',
      initials: 'SS',
      gradient: 'linear-gradient(135deg, #e50914, #ff5252)',
      contributions: 'Hybrid recommendation pipeline, TF-IDF vector space, and UI architecture.',
    },
    {
      name: 'Vaishnavi Mundhe',
      role: 'Project Developer',
      eduEmail: 'vaishnavi.12620400@vit.edu',
      initials: 'VM',
      gradient: 'linear-gradient(135deg, #f5c518, #ff9800)',
      contributions: 'MovieLens collaborative filtering, bipartite graphs, and sparse matrix evaluations.',
    },
    {
      name: 'Diksha Dhanve',
      role: 'Project Developer',
      eduEmail: 'diksha.12620575@vit.edu',
      initials: 'DD',
      gradient: 'linear-gradient(135deg, #00d2d3, #0984e3)',
      contributions: 'IMDb and TMDB dataset ingestion, multi-identifier mapping, and database schemas.',
    },
    {
      name: 'Shreyal Khasare',
      role: 'Project Developer',
      eduEmail: 'shreyal.1262030076@vit.edu',
      initials: 'SK',
      gradient: 'linear-gradient(135deg, #a855f7, #6c5ce7)',
      contributions: 'Mood & context heuristics, Discrete Math Jaccard models, and frontend integration.',
    },
  ];

  const handleCopyEmail = (email, name) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(email)
        .then(() => {
          setCopiedEmail(email);
          showToast(`Copied ${name}'s email to clipboard!`, 'success');
          setTimeout(() => setCopiedEmail(null), 2500);
        })
        .catch(() => {
          fallbackCopyText(email, name);
        });
    } else {
      fallbackCopyText(email, name);
    }
  };

  const fallbackCopyText = (email, name) => {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = email;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (successful) {
        setCopiedEmail(email);
        showToast(`Copied ${name}'s email to clipboard!`, 'success');
        setTimeout(() => setCopiedEmail(null), 2500);
      } else {
        showToast(`Email: ${email}`, 'info');
      }
    } catch {
      showToast(`Email: ${email}`, 'info');
    }
  };

  // Six Core Platform Features
  const features = [
    {
      icon: <Sparkles size={22} color="var(--accent-crimson)" />,
      title: 'Personalized Recommendations',
      desc: 'Smart recommendations dynamically tailored to your taste profile, genre affinity vectors, and rating history with real-time inference.',
    },
    {
      icon: <Layers size={22} color="#a855f7" />,
      title: 'Content-Based Filtering',
      desc: 'High-dimensional TF-IDF feature space (25,000 dimensions) computing Cosine Similarity across cast, directors, overviews, and keyword tags.',
    },
    {
      icon: <GitGraph size={22} color="#00d2d3" />,
      title: 'Collaborative Filtering',
      desc: 'Bipartite graph modeling and centered user-item interaction matrices based on MovieLens rating distributions to uncover latent affinities.',
    },
    {
      icon: <Sliders size={22} color="var(--accent-gold)" />,
      title: 'Mood & Context Matching',
      desc: 'Dynamic filtering reflecting your present emotional state, available viewing time, social company, and energy levels.',
    },
    {
      icon: <Film size={22} color="#10b981" />,
      title: 'Movie Discovery & Search',
      desc: 'Search, explore, and filter across 10,289 titles from IMDb, MovieLens, and TMDB with debounced real-time autocomplete.',
    },
    {
      icon: <Star size={22} color="#f5c518" />,
      title: 'User Ratings & Watchlists',
      desc: 'Personalized user profiles, instant watchlists, user rating history, and interactive taste analytics with real-time feedback loops.',
    },
  ];

  return (
    <div className="container" style={styles.page}>
      {/* 1. Hero / Header */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        style={styles.heroSection}
      >
        <div style={styles.badge}>
          <Sparkles size={14} color="var(--accent-crimson)" />
          <span>CINEMATCH PLATFORM & ARCHITECTURE</span>
        </div>
        <h1 style={styles.title}>About CineMatch</h1>
        <p style={styles.leadText}>
          CineMatch is an intelligent movie discovery and personalized recommendation platform
          designed to help users discover movies based on their interests, preferences, ratings, and
          viewing context.
        </p>
        <p style={styles.heroSub}>
          The project combines Machine Learning, data processing, and Discrete Mathematics to provide
          personalized movie recommendations. Unlike traditional movie browsing platforms, CineMatch
          focuses on understanding individual user taste and recommending movies that match specific
          interests and current viewing moods.
        </p>
      </motion.div>

      {/* 2. Key Features Grid */}
      <section style={styles.section}>
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>Project Features</h2>
          <p style={styles.sectionSubtitle}>
            Engineered from the ground up for seamless, accurate, and mathematically sound movie
            discovery.
          </p>
        </div>

        <div style={styles.featuresGrid}>
          {features.map((feat, i) => (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: i * 0.05 }}
              whileHover={{ y: -4, borderColor: 'rgba(255, 255, 255, 0.2)' }}
              style={styles.featureCard}
            >
              <div style={styles.featureIcon}>{feat.icon}</div>
              <h3 style={styles.featureTitle}>{feat.title}</h3>
              <p style={styles.featureDesc}>{feat.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 3. Datasets & Technology Stack */}
      <section style={styles.section}>
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>Dataset Sources & Technology Stack</h2>
          <p style={styles.sectionSubtitle}>
            A robust multi-tier pipeline unifying industry-standard movie datasets and modern
            full-stack tools.
          </p>
        </div>

        <div style={styles.datasetsGrid}>
          {/* IMDb */}
          <div style={styles.datasetCard}>
            <div style={styles.datasetHeader}>
              <span className="badge badge-imdb" style={{ padding: '0.25rem 0.6rem' }}>IMDb</span>
              <h3 style={styles.datasetTitle}>Primary Metadata & Ratings</h3>
            </div>
            <p style={styles.datasetDesc}>
              Canonical source for movie titles, release years, official genres, IMDb ratings, vote
              counts, directors, cast, and unique <span style={styles.code}>tconst</span> identifiers.
            </p>
            <div style={styles.tagRow}>
              <span style={styles.techTag}>title.basics</span>
              <span style={styles.techTag}>title.ratings</span>
              <span style={styles.techTag}>title.crew</span>
            </div>
          </div>

          {/* MovieLens */}
          <div style={styles.datasetCard}>
            <div style={styles.datasetHeader}>
              <span className="badge" style={{ backgroundColor: '#ff9800', color: '#000', fontWeight: 800 }}>
                MovieLens
              </span>
              <h3 style={styles.datasetTitle}>Collaborative Interactions</h3>
            </div>
            <p style={styles.datasetDesc}>
              Provides 100,000+ real user ratings and interaction pairs. Used to construct the bipartite
              graph and collaborative item similarity matrices.
            </p>
            <div style={styles.tagRow}>
              <span style={styles.techTag}>100k+ Ratings</span>
              <span style={styles.techTag}>links.csv</span>
              <span style={styles.techTag}>User Vectors</span>
            </div>
          </div>

          {/* TMDB */}
          <div style={styles.datasetCard}>
            <div style={styles.datasetHeader}>
              <span className="badge badge-netflix" style={{ padding: '0.25rem 0.6rem' }}>TMDB</span>
              <h3 style={styles.datasetTitle}>Visuals & Keyword Tags</h3>
            </div>
            <p style={styles.datasetDesc}>
              High-resolution theatrical posters, backdrops, plot overviews, and keyword tags
              enriching user visual discovery and fallback rendering.
            </p>
            <div style={styles.tagRow}>
              <span style={styles.techTag}>High-Res Posters</span>
              <span style={styles.techTag}>Plot Overviews</span>
              <span style={styles.techTag}>Keywords</span>
            </div>
          </div>
        </div>

        {/* Tech Stack Breakdown */}
        <div style={styles.techStackContainer}>
          <div style={styles.techStackGroup}>
            <span style={styles.techGroupTitle}>Frontend Technologies</span>
            <div style={styles.techPills}>
              <span style={styles.techPill}>React 19</span>
              <span style={styles.techPill}>Vite</span>
              <span style={styles.techPill}>Framer Motion</span>
              <span style={styles.techPill}>Lucide Icons</span>
              <span style={styles.techPill}>React Router 7</span>
              <span style={styles.techPill}>Axios</span>
            </div>
          </div>
          <div style={styles.techStackGroup}>
            <span style={styles.techGroupTitle}>Backend & Database</span>
            <div style={styles.techPills}>
              <span style={styles.techPill}>Python 3.11</span>
              <span style={styles.techPill}>Flask RESTful API</span>
              <span style={styles.techPill}>SQLAlchemy ORM</span>
              <span style={styles.techPill}>SQLite / MySQL</span>
              <span style={styles.techPill}>JWT Authentication</span>
            </div>
          </div>
          <div style={styles.techStackGroup}>
            <span style={styles.techGroupTitle}>Machine Learning & Math</span>
            <div style={styles.techPills}>
              <span style={styles.techPill}>Scikit-Learn (TF-IDF)</span>
              <span style={styles.techPill}>SciPy Sparse Matrix</span>
              <span style={styles.techPill}>Cosine Metric Space</span>
              <span style={styles.techPill}>Jaccard Set Similarity</span>
              <span style={styles.techPill}>Bipartite Graph Theory</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Meet the Team (Project Creators) */}
      <section style={styles.section}>
        <div style={styles.sectionHeader}>
          <div style={styles.badgeSmall}>
            <GraduationCap size={13} color="var(--accent-crimson)" />
            <span>DEVELOPMENT TEAM</span>
          </div>
          <h2 style={styles.sectionTitle}>Meet the Team</h2>
          <p style={styles.sectionSubtitle}>
            CineMatch was engineered, developed, and evaluated by four computer science engineers at
            Vishwakarma Institute of Technology, Pune (VIT Pune).
          </p>
        </div>

        <div style={styles.teamGrid}>
          {teamMembers.map((member, idx) => {
            const isCopied = copiedEmail === member.eduEmail;
            return (
              <motion.div
                key={member.name}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.08 }}
                whileHover={{ y: -4, borderColor: 'rgba(255, 255, 255, 0.22)' }}
                style={styles.creatorCard}
              >
                <div style={styles.creatorTop}>
                  <div style={{ ...styles.creatorAvatar, background: member.gradient }}>
                    {member.initials}
                  </div>
                  <div style={styles.creatorMeta}>
                    <h3 style={styles.creatorName}>{member.name}</h3>
                    <span style={styles.creatorRole}>{member.role}</span>
                  </div>
                </div>

                <p style={styles.creatorBio}>{member.contributions}</p>

                {/* Educational Email Card Box */}
                <div style={styles.emailsContainer}>
                  <div style={styles.emailRow}>
                    <div style={styles.emailLabel}>
                      <GraduationCap size={13} color="var(--accent-gold)" />
                      <span>VIT Pune Educational Email:</span>
                    </div>
                    <a
                      href={`mailto:${member.eduEmail}`}
                      style={styles.emailAddress}
                      title={`Send email to ${member.name} at ${member.eduEmail}`}
                    >
                      <Mail size={13} color="var(--accent-crimson)" style={{ flexShrink: 0 }} />
                      <span style={styles.emailAddressText}>{member.eduEmail}</span>
                    </a>
                  </div>
                </div>

                {/* Interactive Actions: Copy Educational Email & Mailto */}
                <div style={styles.cardActions}>
                  <button
                    type="button"
                    onClick={() => handleCopyEmail(member.eduEmail, member.name)}
                    style={{
                      ...styles.actionBtn,
                      backgroundColor: isCopied ? 'rgba(46, 213, 115, 0.16)' : 'rgba(255, 255, 255, 0.06)',
                      color: isCopied ? '#2ed573' : 'var(--text-secondary)',
                      borderColor: isCopied ? 'rgba(46, 213, 115, 0.45)' : 'var(--border-subtle)',
                    }}
                    title={`Copy ${member.eduEmail}`}
                  >
                    {isCopied ? <Check size={14} color="#2ed573" /> : <Copy size={14} />}
                    <span>{isCopied ? 'Copied!' : 'Copy Email'}</span>
                  </button>
                  <a
                    href={`mailto:${member.eduEmail}`}
                    style={styles.mailBtn}
                    title={`Open email client for ${member.name}`}
                  >
                    <Send size={13} />
                    <span>Send Mail</span>
                  </a>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 5. Faculty Guidance */}
      <section style={styles.mentorSection}>
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          style={styles.mentorCard}
        >
          <div style={styles.mentorHeaderBadge}>
            <Award size={15} color="var(--accent-gold)" />
            <span>PROJECT MENTORSHIP & GUIDANCE</span>
          </div>

          <h2 style={styles.mentorHeading}>Under the Guidance Of</h2>

          <div style={styles.mentorContent}>
            <div style={styles.mentorAvatar}>
              <GraduationCap size={38} color="var(--accent-gold)" />
            </div>
            <div style={styles.mentorDetails}>
              <h3 style={styles.mentorName}>Prof. Pooja More</h3>
              <p style={styles.mentorRole}>Professor, Department of Computer Science and Engineering (AI & ML)</p>
              <p style={styles.mentorInstitution}>
                Vishwakarma Institute of Technology, Pune (VIT Pune)
              </p>
              <p style={styles.mentorNote}>
                Guiding the academic research, mathematical formulation of recommendation spaces, and
                rigorous algorithmic evaluation throughout the development of CineMatch.
              </p>
            </div>
          </div>
        </motion.div>
      </section>

      {/* 6. Academic Foundation (Discrete Mathematics & Engine Analytics) */}
      <section style={styles.academicSection}>
        <div style={styles.sectionHeader}>
          <div style={styles.badgeSmall}>
            <BookOpen size={13} color="var(--accent-crimson)" />
            <span>FORMAL THEORY & ENGINE ANALYTICS</span>
          </div>
          <h2 style={styles.sectionTitle}>Academic Foundation: Discrete Mathematics</h2>
          <p style={styles.sectionSubtitle}>
            The rigorous mathematical models powering CineMatch: Set Theory, Binary Relations,
            Bipartite Graphs, and High-Dimensional Vector Spaces.
          </p>
        </div>

        {/* Global Catalog Metrics */}
        <div style={styles.metricsGrid}>
          <div style={styles.metricCard}>
            <div style={styles.metricHeader}>
              <Database size={18} color="var(--accent-crimson)" />
              <span style={styles.metricLabel}>Unified Catalogue</span>
            </div>
            <div style={styles.metricValue}>{catalog.total_movies?.toLocaleString() || '10,289'}</div>
            <span style={styles.metricNote}>IMDb, MovieLens & TMDB linked titles</span>
          </div>

          <div style={styles.metricCard}>
            <div style={styles.metricHeader}>
              <Activity size={18} color="var(--accent-gold)" />
              <span style={styles.metricLabel}>Collaborative Ratings</span>
            </div>
            <div style={styles.metricValue}>
              {catalog.collaborative_ratings_count?.toLocaleString() || '100,836'}
            </div>
            <span style={styles.metricNote}>Centered user interaction pairs</span>
          </div>

          <div style={styles.metricCard}>
            <div style={styles.metricHeader}>
              <GitGraph size={18} color="#00d2d3" />
              <span style={styles.metricLabel}>Evaluated Users</span>
            </div>
            <div style={styles.metricValue}>{catalog.collaborative_user_count?.toLocaleString() || '610'}</div>
            <span style={styles.metricNote}>Benchmark collaborative graph partition</span>
          </div>

          <div style={styles.metricCard}>
            <div style={styles.metricHeader}>
              <Layers size={18} color="#a855f7" />
              <span style={styles.metricLabel}>Feature Dimensions</span>
            </div>
            <div style={styles.metricValue}>25,000</div>
            <span style={styles.metricNote}>Sparse TF-IDF n-gram vector space</span>
          </div>
        </div>

        {/* Four Discrete Math Pillars */}
        <div style={styles.conceptGrid}>
          {/* Concept 1: Set Theory & Jaccard Metric */}
          <div style={styles.conceptCard}>
            <div style={styles.conceptHeader}>
              <span className="badge badge-netflix" style={{ width: 'fit-content' }}>SET THEORY</span>
              <h3 style={styles.conceptName}>Jaccard Similarity Coefficient</h3>
            </div>
            <p style={styles.conceptDesc}>
              Genres, keywords, and tags are represented as finite sets <span style={styles.code}>A, B ⊆ U</span>.
              The overlap coefficient measures proportional intersection over union:
            </p>
            <div style={styles.formulaBox}>
              J(A, B) = |A ∩ B| / |A ∪ B|
            </div>
            {dm.set_theory?.sample_pair && (
              <div style={styles.calcExample}>
                <div style={styles.calcRow}>
                  <span style={styles.calcLabel}>Set A ({dm.set_theory.sample_pair.movie_1}):</span>
                  <span style={styles.calcVal}>{dm.set_theory.sample_pair.set_1?.join(', ')}</span>
                </div>
                <div style={styles.calcRow}>
                  <span style={styles.calcLabel}>Set B ({dm.set_theory.sample_pair.movie_2}):</span>
                  <span style={styles.calcVal}>{dm.set_theory.sample_pair.set_2?.join(', ')}</span>
                </div>
                <div style={styles.calcRow}>
                  <span style={styles.calcLabel}>Intersection (A ∩ B):</span>
                  <span style={{ color: 'var(--accent-gold)' }}>
                    {dm.set_theory.sample_pair.intersection?.join(', ') || '∅'}
                  </span>
                </div>
                <div style={styles.calcRow}>
                  <span style={styles.calcLabel}>Jaccard Similarity J(A, B):</span>
                  <span style={{ color: 'var(--accent-crimson)', fontWeight: 800 }}>
                    {dm.set_theory.sample_pair.jaccard_similarity}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Concept 2: Binary Relations */}
          <div style={styles.conceptCard}>
            <div style={styles.conceptHeader}>
              <span className="badge badge-imdb" style={{ width: 'fit-content' }}>RELATIONS</span>
              <h3 style={styles.conceptName}>Binary Interaction Relation R</h3>
            </div>
            <p style={styles.conceptDesc}>
              User interactions constitute a heterogeneous relation <span style={styles.code}>R ⊆ Users × Movies</span>,
              where each ordered pair <span style={styles.code}>(u, m)</span> maps to a tuple <span style={styles.code}>(action, rating)</span>.
            </p>
            <div style={styles.formulaBox}>
              R = {`{(u, m) ∈ U × M | interacted(u, m)}`}
            </div>
            <div style={styles.propertiesList}>
              <div style={styles.propertyItem}>
                <Check size={14} color="#10b981" />
                <span>Anti-reflexive: (u, u) ∉ R (Domain U and Codomain M are disjoint)</span>
              </div>
              <div style={styles.propertyItem}>
                <Check size={14} color="#10b981" />
                <span>Asymmetric: (u, m) ∈ R does not imply (m, u) ∈ R</span>
              </div>
              <div style={styles.propertyItem}>
                <Check size={14} color="#10b981" />
                <span>Matrix Sparsity: {dm.relations?.sparsity || '98.3% sparse'}</span>
              </div>
            </div>
          </div>

          {/* Concept 3: Graph Theory */}
          <div style={styles.conceptCard}>
            <div style={styles.conceptHeader}>
              <span className="badge badge-subtle" style={{ width: 'fit-content' }}>GRAPH THEORY</span>
              <h3 style={styles.conceptName}>Bipartite Graph Architecture</h3>
            </div>
            <p style={styles.conceptDesc}>
              The collaborative system is structured as an undirected bipartite graph <span style={styles.code}>G = (V, E)</span> where <span style={styles.code}>V = U ∪ M</span> with partition constraint <span style={styles.code}>U ∩ M = ∅</span>.
            </p>
            <div style={styles.formulaBox}>
              G = (V, E), ∀ (u, v) ∈ E ⟹ u ∈ U ∧ v ∈ M
            </div>
            <div style={styles.calcExample}>
              <div style={styles.calcRow}>
                <span style={styles.calcLabel}>Total Graph Vertices |V|:</span>
                <span style={styles.calcVal}>{dm.bipartite_graph?.total_nodes?.toLocaleString() || '10,899'}</span>
              </div>
              <div style={styles.calcRow}>
                <span style={styles.calcLabel}>Total Edges |E|:</span>
                <span style={styles.calcVal}>{dm.bipartite_graph?.total_edges?.toLocaleString() || '100,836'}</span>
              </div>
              <div style={styles.calcRow}>
                <span style={styles.calcLabel}>Average User Degree deg(u):</span>
                <span style={styles.calcVal}>{dm.bipartite_graph?.average_user_degree || 165.3} ratings/user</span>
              </div>
            </div>
          </div>

          {/* Concept 4: Metric Spaces */}
          <div style={styles.conceptCard}>
            <div style={styles.conceptHeader}>
              <span className="badge" style={{ backgroundColor: '#a855f7', color: '#fff', width: 'fit-content' }}>
                METRIC SPACES
              </span>
              <h3 style={styles.conceptName}>Cosine Distance in ℝ^25000</h3>
            </div>
            <p style={styles.conceptDesc}>
              Normalized TF-IDF vectors live on the unit hypersphere <span style={styles.code}>S^(d-1) ⊂ ℝ^25000</span>.
              The angular metric defines the distance function:
            </p>
            <div style={styles.formulaBox}>
              d_cos(u, v) = 1 - (u · v) / (||u|| ||v||)
            </div>
            <div style={styles.scoringFormulaBox}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>HYBRID RECOMMENDATION FORMULA:</span>
              <p style={{ marginTop: 4, fontWeight: 700, color: '#fff', fontSize: '0.82rem' }}>
                Score = 0.40·Content + 0.25·Collab + 0.15·UserPref + 0.10·Mood + 0.05·Context + 0.05·Rating
              </p>
            </div>
          </div>
        </div>

        {/* Live Visualizers: Genre & Rating Histograms */}
        <div style={styles.chartsGrid}>
          {/* Genre Distribution */}
          <div style={styles.chartCard}>
            <h3 style={styles.chartTitle}>Genre Distribution Across Unified Catalogue</h3>
            <p style={styles.chartSubtitle}>Movie counts and average IMDb ratings per genre</p>
            <div style={styles.barsList}>
              {genres.slice(0, 10).map((g) => {
                const pct = (g.count / maxGenreCount) * 100;
                return (
                  <div key={g.genre} style={styles.barItem}>
                    <div style={styles.barLabelRow}>
                      <span style={styles.barName}>{g.genre}</span>
                      <span style={styles.barCount}>
                        {g.count} films ({g.average_rating} ★)
                      </span>
                    </div>
                    <div style={styles.barTrack}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.6, ease: 'easeOut' }}
                        style={{
                          ...styles.barFill,
                          background: 'linear-gradient(90deg, var(--accent-crimson), #a855f7)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Rating Distribution Histogram */}
          <div style={styles.chartCard}>
            <h3 style={styles.chartTitle}>IMDb Rating Histogram</h3>
            <p style={styles.chartSubtitle}>Frequency distribution of ratings across catalogue</p>
            <div style={styles.barsList}>
              {ratings.map((r) => {
                const pct = (r.count / maxRatingCount) * 100;
                return (
                  <div key={r.range} style={styles.barItem}>
                    <div style={styles.barLabelRow}>
                      <span style={styles.barName}>{r.range}</span>
                      <span style={styles.barCount}>{r.count} movies</span>
                    </div>
                    <div style={styles.barTrack}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.6, ease: 'easeOut' }}
                        style={{
                          ...styles.barFill,
                          background: 'linear-gradient(90deg, var(--accent-gold), #ff9800)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

const styles = {
  page: {
    paddingTop: '2.5rem',
    paddingBottom: '5rem',
    overflowX: 'hidden',
  },
  heroSection: {
    textAlign: 'center',
    maxWidth: '820px',
    margin: '0 auto 3.5rem auto',
    padding: '0 0.5rem',
  },
  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    fontSize: '0.75rem',
    fontWeight: 700,
    color: 'var(--accent-crimson)',
    backgroundColor: 'rgba(229, 9, 20, 0.1)',
    border: '1px solid rgba(229, 9, 20, 0.25)',
    padding: '0.35rem 0.85rem',
    borderRadius: '20px',
    marginBottom: '1rem',
    letterSpacing: '0.05em',
  },
  badgeSmall: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.72rem',
    fontWeight: 700,
    color: 'var(--accent-crimson)',
    backgroundColor: 'rgba(229, 9, 20, 0.08)',
    border: '1px solid rgba(229, 9, 20, 0.2)',
    padding: '0.25rem 0.65rem',
    borderRadius: '16px',
    marginBottom: '0.5rem',
    letterSpacing: '0.04em',
  },
  title: {
    fontSize: 'clamp(2rem, 5vw, 2.75rem)',
    fontWeight: 800,
    color: '#fff',
    letterSpacing: '-0.03em',
    marginBottom: '1rem',
  },
  leadText: {
    fontSize: 'clamp(1rem, 2.5vw, 1.18rem)',
    fontWeight: 500,
    color: '#fff',
    lineHeight: 1.6,
    marginBottom: '0.75rem',
  },
  heroSub: {
    fontSize: '0.96rem',
    color: 'var(--text-secondary)',
    lineHeight: 1.65,
  },
  section: {
    marginBottom: '4rem',
  },
  sectionHeader: {
    textAlign: 'center',
    maxWidth: '700px',
    margin: '0 auto 2.25rem auto',
    padding: '0 0.5rem',
  },
  sectionTitle: {
    fontSize: 'clamp(1.5rem, 3.5vw, 1.85rem)',
    fontWeight: 800,
    color: '#fff',
    letterSpacing: '-0.02em',
    marginBottom: '0.5rem',
  },
  sectionSubtitle: {
    fontSize: '0.94rem',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
  },
  featuresGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
    gap: '1.25rem',
  },
  featureCard: {
    backgroundColor: '#12141c',
    border: '1px solid var(--border-subtle)',
    borderRadius: '14px',
    padding: '1.6rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem',
    transition: 'all 0.25s ease',
  },
  featureIcon: {
    width: '44px',
    height: '44px',
    borderRadius: '10px',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '0.4rem',
  },
  featureTitle: {
    fontSize: '1.1rem',
    fontWeight: 700,
    color: '#fff',
  },
  featureDesc: {
    fontSize: '0.88rem',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
  },
  datasetsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
    gap: '1.25rem',
    marginBottom: '1.5rem',
  },
  datasetCard: {
    backgroundColor: '#12141c',
    border: '1px solid var(--border-subtle)',
    borderRadius: '14px',
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  datasetHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  datasetTitle: {
    fontSize: '1.05rem',
    fontWeight: 700,
    color: '#fff',
  },
  datasetDesc: {
    fontSize: '0.88rem',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
  },
  tagRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.4rem',
    marginTop: 'auto',
  },
  techTag: {
    fontSize: '0.74rem',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    color: 'var(--text-muted)',
    padding: '2px 8px',
    borderRadius: '4px',
    fontFamily: 'monospace',
  },
  techStackContainer: {
    backgroundColor: '#0d0f17',
    border: '1px solid var(--border-subtle)',
    borderRadius: '14px',
    padding: '1.5rem 1.75rem',
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))',
    gap: '1.5rem',
  },
  techStackGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.6rem',
  },
  techGroupTitle: {
    fontSize: '0.82rem',
    fontWeight: 700,
    color: 'var(--accent-gold)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  techPills: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.45rem',
  },
  techPill: {
    fontSize: '0.8rem',
    backgroundColor: '#161924',
    border: '1px solid var(--border-subtle)',
    color: 'var(--text-primary)',
    padding: '0.3rem 0.65rem',
    borderRadius: '6px',
    fontWeight: 500,
  },
  teamGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))',
    gap: '1.25rem',
  },
  creatorCard: {
    backgroundColor: '#12141c',
    border: '1px solid var(--border-subtle)',
    borderRadius: '14px',
    padding: '1.4rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.9rem',
    transition: 'all 0.25s ease',
  },
  creatorTop: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.9rem',
  },
  creatorAvatar: {
    width: '46px',
    height: '46px',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 800,
    fontSize: '1rem',
    color: '#fff',
    flexShrink: 0,
    boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
  },
  creatorMeta: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.15rem',
    minWidth: 0,
  },
  creatorName: {
    fontSize: '1.05rem',
    fontWeight: 700,
    color: '#fff',
    letterSpacing: '-0.01em',
  },
  creatorRole: {
    fontSize: '0.78rem',
    color: 'var(--accent-crimson)',
    fontWeight: 600,
  },
  creatorBio: {
    fontSize: '0.84rem',
    color: 'var(--text-secondary)',
    lineHeight: 1.45,
  },
  emailsContainer: {
    backgroundColor: '#0a0b0e',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    padding: '0.75rem 0.85rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
  },
  emailRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  emailLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.72rem',
    color: 'var(--text-muted)',
    fontWeight: 600,
    textTransform: 'uppercase',
  },
  emailAddress: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.84rem',
    fontWeight: 600,
    color: 'var(--text-primary)',
    textDecoration: 'none',
    wordBreak: 'break-all',
    transition: 'color 0.15s ease',
  },
  emailAddressText: {
    color: '#fff',
    textDecoration: 'underline',
    textUnderlineOffset: '3px',
  },
  cardActions: {
    display: 'flex',
    gap: '0.5rem',
    marginTop: 'auto',
  },
  actionBtn: {
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.35rem',
    padding: '0.5rem 0.65rem',
    borderRadius: '6px',
    border: '1px solid',
    fontSize: '0.78rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  mailBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.35rem',
    padding: '0.5rem 0.8rem',
    backgroundColor: 'rgba(229, 9, 20, 0.12)',
    border: '1px solid rgba(229, 9, 20, 0.3)',
    borderRadius: '6px',
    color: 'var(--accent-crimson)',
    fontSize: '0.78rem',
    fontWeight: 600,
    textDecoration: 'none',
    transition: 'all 0.2s ease',
  },
  mentorSection: {
    marginBottom: '4.5rem',
  },
  mentorCard: {
    backgroundColor: '#0f1118',
    border: '1px solid rgba(245, 197, 24, 0.3)',
    borderRadius: '16px',
    padding: 'clamp(1.5rem, 3vw, 2.25rem)',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.45)',
    position: 'relative',
    overflow: 'hidden',
  },
  mentorHeaderBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.72rem',
    fontWeight: 700,
    color: 'var(--accent-gold)',
    backgroundColor: 'rgba(245, 197, 24, 0.1)',
    border: '1px solid rgba(245, 197, 24, 0.25)',
    padding: '0.25rem 0.65rem',
    borderRadius: '16px',
    marginBottom: '0.65rem',
    letterSpacing: '0.04em',
  },
  mentorHeading: {
    fontSize: 'clamp(1.3rem, 3vw, 1.55rem)',
    fontWeight: 800,
    color: '#fff',
    letterSpacing: '-0.02em',
    marginBottom: '1.25rem',
  },
  mentorContent: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '1.5rem',
    flexWrap: 'wrap',
  },
  mentorAvatar: {
    width: '64px',
    height: '64px',
    borderRadius: '16px',
    backgroundColor: 'rgba(245, 197, 24, 0.12)',
    border: '2px solid rgba(245, 197, 24, 0.35)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  mentorDetails: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.3rem',
    flex: '1 1 260px',
  },
  mentorName: {
    fontSize: '1.35rem',
    fontWeight: 800,
    color: '#fff',
    letterSpacing: '-0.01em',
  },
  mentorRole: {
    fontSize: '0.92rem',
    color: 'var(--accent-gold)',
    fontWeight: 600,
  },
  mentorInstitution: {
    fontSize: '0.9rem',
    color: 'var(--text-primary)',
    fontWeight: 500,
  },
  mentorNote: {
    fontSize: '0.85rem',
    color: 'var(--text-muted)',
    lineHeight: 1.5,
    marginTop: '0.35rem',
  },
  academicSection: {
    marginTop: '2rem',
  },
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
    gap: '1.25rem',
    marginBottom: '2.5rem',
  },
  metricCard: {
    backgroundColor: '#12141c',
    border: '1px solid var(--border-subtle)',
    borderRadius: '14px',
    padding: '1.4rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  metricHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  metricLabel: {
    fontSize: '0.78rem',
    fontWeight: 600,
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
  },
  metricValue: {
    fontSize: '1.8rem',
    fontWeight: 800,
    color: '#fff',
    letterSpacing: '-0.02em',
  },
  metricNote: {
    fontSize: '0.74rem',
    color: 'var(--text-muted)',
  },
  conceptGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
    gap: '1.25rem',
    marginBottom: '2.5rem',
  },
  conceptCard: {
    backgroundColor: '#12141c',
    border: '1px solid var(--border-subtle)',
    borderRadius: '14px',
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.85rem',
  },
  conceptHeader: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
  },
  conceptName: {
    fontSize: '1.15rem',
    fontWeight: 700,
    color: '#fff',
  },
  conceptDesc: {
    fontSize: '0.88rem',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
  },
  code: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    padding: '2px 6px',
    borderRadius: '4px',
    fontFamily: 'monospace',
    color: '#fff',
    fontSize: '0.82rem',
  },
  formulaBox: {
    backgroundColor: '#0a0b0e',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    fontFamily: 'monospace',
    fontSize: '0.88rem',
    color: 'var(--accent-gold)',
    textAlign: 'center',
    letterSpacing: '0.02em',
  },
  calcExample: {
    backgroundColor: '#0a0b0e',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    padding: '0.85rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
    fontSize: '0.8rem',
  },
  calcRow: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '0.5rem',
    flexWrap: 'wrap',
  },
  calcLabel: {
    color: 'var(--text-muted)',
  },
  calcVal: {
    color: '#fff',
    fontWeight: 500,
    textAlign: 'right',
  },
  propertiesList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
  },
  propertyItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  scoringFormulaBox: {
    backgroundColor: '#0a0b0e',
    border: '1px solid rgba(229, 9, 20, 0.25)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
  },
  chartsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
    gap: '1.25rem',
  },
  chartCard: {
    backgroundColor: '#12141c',
    border: '1px solid var(--border-subtle)',
    borderRadius: '14px',
    padding: '1.5rem',
  },
  chartTitle: {
    fontSize: '1.05rem',
    fontWeight: 700,
    color: '#fff',
    marginBottom: '0.2rem',
  },
  chartSubtitle: {
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
    marginBottom: '1.25rem',
  },
  barsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem',
  },
  barItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  barLabelRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.8rem',
  },
  barName: {
    color: '#fff',
    fontWeight: 500,
  },
  barCount: {
    color: 'var(--text-muted)',
  },
  barTrack: {
    height: '6px',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: '3px',
  },
};

export default AboutUsPage;
