/* ============================================================
   VUE 3 APPLICATION
   — Applies Lesson 5: data(), methods, directives,
     interpolation, v-model, v-for, v-if, v-show, v-on
   ============================================================ */
const { createApp } = Vue;

createApp({
    /* ==========================================================
       DATA — all reactive state of the app
       ========================================================== */
    data() {
        return {
            /* ---------- IDENTITY ---------- */
            fullName: 'Jereme C. Saludo',
            firstName: 'Jereme',

            /* ---------- LOADING SCREEN ---------- */
            loading: true,
            loaderText: 'Initializing...',
            loaderMessages: ['Initializing...', 'Loading assets...', 'Almost there...'],
            loaderIndex: 0,

            /* ---------- NAVIGATION ---------- */
            menuOpen: false,
            scrolled: false,
            activeSection: 'home',
            navLinks: [
                { id: 'home',     label: 'Home' },
                { id: 'about',    label: 'About' },
                { id: 'projects', label: 'Projects' },
                { id: 'contact',  label: 'Contact' }
            ],

            /* ---------- HERO ---------- */
            heroBadge: 'BS COMPUTER SCIENCE • WEB DEVELOPER',
            heroTitle1: '3rd-Year CS',
            heroTitle2: 'Student',
            typewriterText: '',
            typewriterPhrases: ['Web Developer', 'UI Builder', 'Problem Solver', 'Fast Learner'],
            typewriterPhraseIdx: 0,
            typewriterCharIdx: 0,
            typewriterDeleting: false,
            heroDescription: 'Computer Science student at ICI College in Santa Maria, Bulacan. Building responsive, real-time web applications with Vue.js, Node.js, and Firebase.',
            profileImage: 'image/profile-holo.png',
            profileTiltStyle: {},

            socials: [
                { name: 'GitHub',   url: 'https://github.com/Saludo05',         icon: 'fab fa-github' },
                { name: 'Facebook', url: 'https://facebook.com/jereme.saludo.1', icon: 'fab fa-facebook-f' }
            ],

            /* ---------- ABOUT ---------- */
            aboutSubtitle: 'A dedicated 3rd-year Computer Science student with a passion for learning, technology, and building real-world skills.',
            aboutText1: 'My name is <span class="highlight">Jereme C. Saludo</span>. I\'m currently a 3rd-year Computer Science student at <strong>ICI College</strong> in Santa Maria, Bulacan.',
            aboutText2: 'I enjoy turning ideas into working projects — from coding to practical daily skills. I\'m always working to stay sharp both in academics and real-life activities.',

            infoItems: [
                { icon: 'fas fa-graduation-cap', title: 'Education', lines: ['BS Computer Science', 'ICI College'] },
                { icon: 'fas fa-map-marker-alt', title: 'Location',  lines: ['Santa Maria, Bulacan'] },
                { icon: 'fas fa-code',           title: 'Focus',     lines: ['Web & Software Dev'] },
                { icon: 'fas fa-layer-group',    title: 'Interests', lines: ['Real-Time Apps & UI'] }
            ],

            /* ---------- SKILLS ---------- */
            skills: [
                { icon: 'fab fa-html5',   name: 'HTML5 & CSS3',          level: 90, desc: 'Semantic layouts, responsive design, custom animations, and modern glassmorphic UI styling.' },
                { icon: 'fab fa-js',      name: 'JavaScript (ES6+)',     level: 85, desc: 'Interactive DOM logic, Canvas analytics, async workflows, and client-side state management.' },
                { icon: 'fab fa-vuejs',   name: 'Vue.js 3',              level: 85, desc: 'Reactive data binding, directives, and component-structured single-page web applications.' },
                { icon: 'fab fa-node-js', name: 'Node.js & Socket.IO',   level: 80, desc: 'Real-time multiplayer rooms, WebSocket playback syncing, and backend server routing.' },
                { icon: 'fas fa-database',name: 'Firebase (RTDB & Auth)',level: 80, desc: 'Real-time database sync, anonymous authentication, leaderboards, and cloud hosting.' },
                { icon: 'fas fa-bug',     name: 'Debugging & Deployment',level: 85, desc: 'Troubleshooting async flows, testing, and deploying live web apps on Render & GitHub.' }
            ],

            /* ---------- TECH STACK ---------- */
            techStack: [
                { name: 'HTML5',      icon: 'fab fa-html5' },
                { name: 'CSS3',       icon: 'fab fa-css3-alt' },
                { name: 'JavaScript', icon: 'fab fa-js' },
                { name: 'Vue.js 3',   icon: 'fab fa-vuejs' },
                { name: 'Node.js',    icon: 'fab fa-node-js' },
                { name: 'Socket.IO',  icon: 'fas fa-plug' },
                { name: 'Firebase',   icon: 'fas fa-database' },
                { name: 'Git & GitHub', icon: 'fab fa-git-alt' }
            ],

            /* ---------- PROJECTS ---------- */
            projects: [
                {
                    id: 'turbokeys',
                    title: 'TurboKeys: Nitro Racer',
                    category: 'Web Game',
                    icon: 'fas fa-keyboard',
                    image: 'image/project-turbokeys.svg',
                    desc: 'Solo & multiplayer paragraph-typing race game with AI bot racers, 6-digit PIN lobbies, global leaderboards, unlockable cars, and live WPM analytics.',
                    tags: ['HTML/CSS', 'Vanilla JS', 'Firebase RTDB', 'Canvas'],
                    url: 'projects/turbokeys/index.html',
                    repo: 'https://github.com/Saludo05'
                },
                {
                    id: 'culinara',
                    title: 'CULINARA — Recipe Web App',
                    category: 'Web App',
                    icon: 'fas fa-utensils',
                    image: 'image/project-culinara.svg',
                    desc: 'Interactive recipe discovery and cooking companion web application with curated dishes, ingredients, and step-by-step preparation views.',
                    tags: ['Vue 3', 'HTML5', 'CSS3', 'Responsive UI'],
                    url: 'projects/culinara/index.html',
                    repo: 'https://github.com/Saludo05'
                },
                {
                    id: 'watch-together',
                    title: 'Watch Together',
                    category: 'Real-Time App',
                    icon: 'fas fa-play-circle',
                    image: 'image/project-watch-together.svg',
                    desc: 'Private 5-character room video sync app for up to 10 friends with shared video gallery, host playback controls, suggestions, and live chat.',
                    tags: ['Node.js', 'Socket.IO', 'Firebase', 'HTML5 Video'],
                    url: 'https://watch-together-6on8.onrender.com/',
                    repo: 'https://github.com/Saludo05'
                }
            ],

            /* ---------- CONTACT ---------- */
            contactInfo: [
                { icon: 'fas fa-envelope',       title: 'Email',    value: 'jeremesaludo05@gmail.com', href: 'mailto:jeremesaludo05@gmail.com' },
                { icon: 'fas fa-phone-alt',      title: 'Phone',    value: '+63 9709308963',            href: 'tel:+639709308963' },
                { icon: 'fas fa-map-marker-alt', title: 'Location', value: 'Pandi, Bulacan, Philippines', href: '' }
            ],
            form: { name: '', email: '', message: '' },
            sending: false,
            formFeedback: '',

            /* ---------- UI STATE ---------- */
            showBackToTop: false,
            year: new Date().getFullYear()
        };
    },

    /* ==========================================================
       METHODS — actions the app can perform
       ========================================================== */
    methods: {
        /* ---------- NAVIGATION ---------- */
        toggleMenu() {
            this.menuOpen = !this.menuOpen;
        },
        closeMenu() {
            this.menuOpen = false;
        },
        setActive(id) {
            this.activeSection = id;
        },

        /* ---------- 3D PROFILE TILT ---------- */
        onProfileMove(e) {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;
            const rotateY = (x * 18).toFixed(2);
            const rotateX = (-y * 18).toFixed(2);
            this.profileTiltStyle = {
                transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.03, 1.03, 1.03)`
            };
        },
        resetProfileTilt() {
            this.profileTiltStyle = {
                transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)'
            };
        },

        /* ---------- TYPEWRITER (recursive) ---------- */
        type() {
            const phrases = this.typewriterPhrases;
            const current = phrases[this.typewriterPhraseIdx];

            if (this.typewriterDeleting) {
                this.typewriterText = current.substring(0, this.typewriterCharIdx--);
                if (this.typewriterCharIdx < 0) {
                    this.typewriterDeleting = false;
                    this.typewriterPhraseIdx = (this.typewriterPhraseIdx + 1) % phrases.length;
                    setTimeout(this.type, 400);
                    return;
                }
                setTimeout(this.type, 40);
            } else {
                this.typewriterText = current.substring(0, this.typewriterCharIdx++);
                if (this.typewriterCharIdx > current.length) {
                    this.typewriterDeleting = true;
                    setTimeout(this.type, 1600);
                    return;
                }
                setTimeout(this.type, 90);
            }
        },

        /* ---------- SCROLL ---------- */
        handleScroll() {
            /* Navbar background + back-to-top visibility */
            this.scrolled = window.scrollY > 50;
            this.showBackToTop = window.scrollY > 400;

            /* Active nav link detection */
            const scrollPos = window.scrollY + 120;
            const sections = document.querySelectorAll('section[id]');
            sections.forEach((section) => {
                const top = section.offsetTop;
                const height = section.offsetHeight;
                if (scrollPos >= top && scrollPos < top + height) {
                    this.activeSection = section.getAttribute('id');
                }
            });
        },

        scrollToTop() {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        },

        /* ---------- CONTACT FORM ---------- */
        submitForm() {
            this.sending = true;
            this.formFeedback = '';

            setTimeout(() => {
                this.sending = false;
                this.formFeedback = `Thank you, ${this.form.name}! Your message has been sent.`;
                /* v-model resets the form automatically */
                this.form = { name: '', email: '', message: '' };
                setTimeout(() => { this.formFeedback = ''; }, 5000);
            }, 900);
        }
    },

    /* ==========================================================
       MOUNTED — runs once the app is on the page
       ========================================================== */
    mounted() {
        /* ---- Loading screen sequence ---- */
        const loaderInterval = setInterval(() => {
            if (this.loaderIndex < this.loaderMessages.length - 1) {
                this.loaderIndex++;
                this.loaderText = this.loaderMessages[this.loaderIndex];
            }
        }, 120);

        setTimeout(() => {
            clearInterval(loaderInterval);
            this.loading = false;
        }, 350);

        /* ---- Typewriter ---- */
        this.type();

        /* ---- Scroll listener ---- */
        window.addEventListener('scroll', this.handleScroll);
        this.handleScroll();

        /* ---- Scroll reveal (after DOM renders) ---- */
        this.$nextTick(() => {
            const reveals = document.querySelectorAll('.scroll-reveal');
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                    }
                });
            }, { threshold: 0.15 });
            reveals.forEach((el) => observer.observe(el));
        });
    }
}).mount('#app');