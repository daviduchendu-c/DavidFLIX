import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../../components/Icon";
import Logo from "../../components/Logo";
import ThemeToggle from "../../components/ThemeToggle";

// three.js is heavy; load it only for the signed-out landing page.
const PosterGlobe = lazy(() => import("../../components/PosterGlobe"));

const FEATURES = [
	{
		eyebrow: "01 · Search",
		title: "Search movies, shows and people",
		body: "Look up a film, a series or an actor. Results come straight from TMDB, with posters and release details.",
		art: (showcase) => <SearchPreview trending={showcase} />,
	},
	{
		eyebrow: "02 · History",
		title: "Your searches, kept for you",
		body: "Every search is saved to your profile, so the title you looked up last week is one click away. Remove anything you don't need.",
		art: <HistoryMock />,
	},
	{
		eyebrow: "03 · Anywhere",
		title: "Trailers on any screen",
		body: "WorldFLIX runs in the browser on your phone, tablet, laptop and TV. Sign in once and pick up where you left off.",
		art: (showcase) => <DevicesMock items={showcase} />,
	},
];

const AuthScreen = () => {
	const [email, setEmail] = useState("");
	const [showcase, setShowcase] = useState(null);
	const navigate = useNavigate();

	useEffect(() => {
		let cancelled = false;
		axios
			.get("/api/v1/public/showcase")
			.then((res) => !cancelled && setShowcase(res.data.content || []))
			.catch(() => !cancelled && setShowcase([]));
		return () => {
			cancelled = true;
		};
	}, []);

	const openTitle = useCallback(() => navigate("/signup"), [navigate]);

	const handleFormSubmit = (e) => {
		e.preventDefault();
		navigate("/signup?email=" + encodeURIComponent(email));
	};

	return (
		<div className='overflow-x-hidden bg-surface-page text-ink-strong'>
			{/* hero: a quiet centred column, then the loud thing, a globe of this week's titles */}
			<div className='grid-field border-b border-line-subtle'>
				<header className='reveal-soft mx-auto flex max-w-layout items-center justify-between px-4 py-4 md:px-8'>
					<div className='sm:hidden'>
						<Logo />
					</div>
					<div className='hidden sm:block'>
						<Logo size='lg' />
					</div>
					<div className='flex items-center gap-2'>
						<ThemeToggle />
						<Link to={"/login"} className='btn-ghost btn-sm whitespace-nowrap'>
							Sign in
						</Link>
					</div>
				</header>

				<div className='mx-auto flex w-[min(100%-44px,720px)] flex-col items-center pt-14 text-center md:pt-20'>
					<p className='eyebrow reveal-soft mb-6' style={{ animationDelay: "60ms" }}>
						Movies · TV shows · Trailers
					</p>
					<h1
						className='font-expanded text-[clamp(38px,6vw,72px)] leading-[1.02] tracking-[-0.02em]'
						aria-label='Every trailer. One place.'
					>
						<span className='reveal-line' aria-hidden='true'>
							<span style={{ animationDelay: "120ms" }}>Every trailer.</span>
						</span>
						<span className='reveal-line' aria-hidden='true'>
							<span className='text-azure' style={{ animationDelay: "230ms" }}>
								One place.
							</span>
						</span>
					</h1>
					<p className='reveal-soft mt-6 max-w-xl text-lg text-ink-body' style={{ animationDelay: "420ms" }}>
						Spin through what the world is watching this week, play the trailers, and find something for
						tonight. Free to join.
					</p>

					<form
						className='reveal-soft mt-8 flex w-full max-w-xl flex-col gap-3 sm:flex-row'
						style={{ animationDelay: "540ms" }}
						onSubmit={handleFormSubmit}
					>
						<label htmlFor='hero-email' className='sr-only'>
							Email address
						</label>
						<input
							id='hero-email'
							type='email'
							required
							placeholder='Email address'
							className='field flex-1'
							value={email}
							onChange={(e) => setEmail(e.target.value)}
						/>
						<button className='btn-primary btn-lg'>
							Get started
							<Icon name='arrow_forward' size={20} />
						</button>
					</form>
					<p className='reveal-soft mt-3 text-sm text-ink-faint' style={{ animationDelay: "600ms" }}>
						Already have an account?{" "}
						<Link to='/login' className='font-semibold text-link hover:text-link-hover'>
							Sign in
						</Link>
					</p>
				</div>

				<div className='mx-auto mt-12 w-[min(100vw-24px,780px)] md:mt-16'>
					{showcase === null ? (
						<div className='aspect-square' aria-hidden='true' />
					) : showcase.length ? (
						<>
							<Suspense fallback={<div className='aspect-square' aria-hidden='true' />}>
								<PosterGlobe items={showcase} onSelect={openTitle} />
							</Suspense>
							<p className='pb-16 text-center text-sm text-ink-faint'>
								This week&apos;s trending titles. Drag to spin, pick one to start watching.
							</p>
						</>
					) : (
						<img
							src='/illustrations/screen.svg'
							alt='WorldFLIX home screen on a TV'
							className='mx-auto w-full max-w-2xl pb-16'
						/>
					)}
				</div>
			</div>

			{/* features */}
			<div className='mx-auto flex max-w-layout flex-col gap-24 px-4 py-24 md:px-8 lg:gap-32 lg:py-32'>
				{FEATURES.map((feature, i) => (
					<section
						key={feature.eyebrow}
						className={`grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-16 ${i % 2 ? "md:[&>*:first-child]:order-2" : ""}`}
					>
						<div>
							<p className='eyebrow mb-4'>{feature.eyebrow}</p>
							<h2 className='font-expanded text-[clamp(26px,3.4vw,38px)]'>{feature.title}</h2>
							<p className='mt-4 max-w-lg text-lg text-ink-body'>{feature.body}</p>
						</div>
						<div>{typeof feature.art === "function" ? feature.art(showcase) : feature.art}</div>
					</section>
				))}
			</div>

			{/* closing call to action */}
			<div className='border-t border-line-subtle bg-surface-card'>
				<div className='mx-auto flex max-w-layout flex-col items-start justify-between gap-6 px-4 py-16 md:flex-row md:items-center md:px-8'>
					<div>
						<h2 className='font-expanded text-[clamp(26px,3.4vw,38px)]'>Ready to watch?</h2>
						<p className='mt-2 text-ink-body'>Create an account in under a minute.</p>
					</div>
					<Link to='/signup' className='btn-primary btn-lg'>
						Create account
						<Icon name='arrow_forward' size={20} />
					</Link>
				</div>
			</div>
		</div>
	);
};

const PREVIEW_TABS = [
	{ value: "movie", label: "Movies", placeholder: "Search for a movie" },
	{ value: "tv", label: "TV shows", placeholder: "Search for a TV show" },
	{ value: "person", label: "People", placeholder: "Search for an actor" },
];

// A working search for signed-out visitors: live results as they type, and
// picking one asks them to create an account or sign in to watch it.
function SearchPreview({ trending }) {
	const [tab, setTab] = useState("movie");
	const [term, setTerm] = useState("");
	const [results, setResults] = useState(null); // null: show trending
	const [loading, setLoading] = useState(false);
	const [picked, setPicked] = useState(null);
	const requestRef = useRef(null);

	useEffect(() => {
		const q = term.trim();
		if (q.length < 2) {
			requestRef.current?.abort();
			setResults(null);
			setLoading(false);
			return;
		}
		const timer = setTimeout(async () => {
			requestRef.current?.abort();
			const controller = new AbortController();
			requestRef.current = controller;
			setLoading(true);
			try {
				const res = await axios.get(`/api/v1/public/search/${tab}/${encodeURIComponent(q)}`, {
					signal: controller.signal,
				});
				setResults(res.data.content || []);
			} catch (error) {
				if (axios.isCancel(error)) return;
				setResults([]);
			} finally {
				if (requestRef.current === controller) setLoading(false);
			}
		}, 280);
		return () => clearTimeout(timer);
	}, [term, tab]);

	useEffect(() => () => requestRef.current?.abort(), []);

	const trendingItems = (trending || [])
		.filter((item) => item.poster)
		.slice(0, 3)
		.map((item) => ({ id: item.id, title: item.title, image: item.poster }));
	const shown = results ?? trendingItems;
	const placeholder = PREVIEW_TABS.find((t) => t.value === tab).placeholder;

	return (
		<div className='card relative overflow-hidden p-6'>
			<div className='mb-5 flex gap-5 border-b border-line-subtle text-sm' role='tablist' aria-label='Search category'>
				{PREVIEW_TABS.map((t) => (
					<button
						key={t.value}
						type='button'
						role='tab'
						aria-selected={tab === t.value}
						className={`tab ${tab === t.value ? "tab-active" : ""}`}
						onClick={() => setTab(t.value)}
					>
						{t.label}
					</button>
				))}
			</div>

			<form className='relative' role='search' onSubmit={(e) => e.preventDefault()}>
				<label htmlFor='preview-search' className='sr-only'>
					{placeholder}
				</label>
				<Icon
					name='search'
					size={20}
					className='pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint'
				/>
				<input
					id='preview-search'
					type='search'
					value={term}
					onChange={(e) => setTerm(e.target.value)}
					onKeyDown={(e) => e.key === "Escape" && setTerm("")}
					placeholder={placeholder}
					autoComplete='off'
					className='field pl-11 pr-11 [&::-webkit-search-cancel-button]:hidden'
				/>
				{loading ? (
					<span
						className='absolute right-3.5 top-1/2 size-5 -translate-y-1/2 animate-spin rounded-full border-2 border-line border-t-azure'
						aria-hidden='true'
					/>
				) : (
					term && (
						<button
							type='button'
							onClick={() => setTerm("")}
							className='absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-sm text-ink-faint hover:text-ink-strong'
							aria-label='Clear search'
						>
							<Icon name='close' size={20} />
						</button>
					)
				)}
			</form>

			<p className='mt-4 text-sm text-ink-faint' aria-live='polite'>
				{results === null
					? "Trending now. Try a title you love."
					: results.length
						? "Pick one to start watching."
						: `No matches for “${term.trim()}”.`}
			</p>

			<div className={`mt-3 grid grid-cols-3 gap-3 transition-opacity duration-fast ${loading ? "opacity-60" : ""}`}>
				{shown.length
					? shown.slice(0, 3).map((item) => (
							<button
								key={item.id}
								type='button'
								onClick={() => setPicked(item)}
								className='group min-w-0 rounded-sm text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azure'
							>
								<div className='overflow-hidden rounded-sm border border-line-subtle'>
									<img
										src={"https://image.tmdb.org/t/p/w342" + item.image}
										alt=''
										loading='lazy'
										className='aspect-[2/3] w-full object-cover transition-transform duration-slow ease-out group-hover:scale-105'
									/>
								</div>
								<p className='mt-2 truncate text-sm font-semibold text-ink-body group-hover:text-ink-strong'>
									{item.title}
								</p>
								{(item.year || item.department) && (
									<p className='truncate text-xs text-ink-faint'>{item.year || item.department}</p>
								)}
							</button>
					  ))
					: results === null && [0, 1, 2].map((i) => <div key={i} className='shimmer aspect-[2/3] rounded-sm' />)}
			</div>

			{picked && (
				<div
					className='absolute inset-0 z-10 flex items-center justify-center bg-surface-card/85 p-6 backdrop-blur-sm'
					role='dialog'
					aria-label={`Sign up to watch ${picked.title}`}
					onKeyDown={(e) => e.key === "Escape" && setPicked(null)}
				>
					<div className='flex max-w-xs flex-col items-center text-center'>
						<img
							src={"https://image.tmdb.org/t/p/w185" + picked.image}
							alt=''
							className='mb-4 aspect-[2/3] w-20 rounded-sm object-cover shadow-md'
						/>
						<p className='font-expanded text-lg font-bold text-ink-strong'>Watch {picked.title}</p>
						<p className='mt-1 text-sm text-ink-body'>Create a free account to play trailers and save your searches.</p>
						<div className='mt-5 flex w-full flex-col gap-2'>
							<Link to='/signup' className='btn-primary' autoFocus>
								Create account
								<Icon name='arrow_forward' size={18} />
							</Link>
							<Link to='/login' className='btn-ghost'>
								Sign in
							</Link>
						</div>
						<button
							type='button'
							onClick={() => setPicked(null)}
							className='mt-3 text-sm font-semibold text-ink-faint hover:text-ink-strong'
						>
							Keep browsing
						</button>
					</div>
				</div>
			)}
		</div>
	);
}

// Laptop, tablet and phone, each showing a real trending title. Falls back to
// the flat illustration until the showcase has art.
function DevicesMock({ items }) {
	const art = (items || []).filter((item) => item.backdrop && item.poster);
	if (art.length < 7) {
		return <img src='/illustrations/devices.svg' alt='WorldFLIX on a laptop, tablet and phone' className='w-full' />;
	}
	const [hero, tablet, phone, ...row] = art;
	const backdrop = (path) => "https://image.tmdb.org/t/p/w780" + path;
	const poster = (path) => "https://image.tmdb.org/t/p/w342" + path;
	const Play = ({ size }) => (
		<span className='flex items-center justify-center rounded-full bg-azure text-white shadow-md' style={{ width: size, height: size }}>
			<Icon name='play_arrow' size={size * 0.6} />
		</span>
	);

	return (
		<div className='relative mx-auto aspect-[5/4] w-full max-w-xl' role='img' aria-label='WorldFLIX on a laptop, tablet and phone'>
			{/* laptop */}
			<div className='absolute left-[10%] top-[4%] w-[78%]'>
				<div className='rounded-t-xl border-[6px] border-b-0 border-navy bg-navy shadow-lg'>
					<div className='relative aspect-[16/10] overflow-hidden rounded-t-md bg-[#010F1F]'>
						<img src={backdrop(hero.backdrop)} alt='' loading='lazy' className='absolute inset-x-0 top-0 h-[68%] w-full object-cover' />
						<div className='absolute inset-x-0 top-0 h-[68%] bg-gradient-to-r from-navy/90 via-navy/40 to-transparent' />
						<div className='absolute left-[6%] top-[12%] flex w-[55%] flex-col gap-1.5'>
							<p className='font-expanded truncate text-[clamp(11px,1.5vw,17px)] font-bold leading-tight text-offwhite'>{hero.title}</p>
							<span className='w-fit rounded-sm bg-azure px-2 py-0.5 text-[9px] font-bold text-white'>Play trailer</span>
						</div>
						<div className='absolute bottom-[5%] left-[4%] right-[4%] grid grid-cols-4 gap-[2.5%]'>
							{row.slice(0, 4).map((item) => (
								<img key={item.id} src={backdrop(item.backdrop)} alt='' loading='lazy' className='aspect-video w-full rounded-[3px] object-cover' />
							))}
						</div>
					</div>
				</div>
				<div className='relative -mx-[6%] h-3 rounded-b-xl bg-[#123A5C] shadow-md'>
					<span className='absolute left-1/2 top-0 h-1 w-[14%] -translate-x-1/2 rounded-b-md bg-navy' />
				</div>
			</div>

			{/* tablet */}
			<div className='absolute bottom-[3%] right-0 w-[30%] rounded-xl border-[5px] border-navy bg-navy shadow-lg'>
				<div className='relative aspect-[3/4] overflow-hidden rounded-md'>
					<img src={poster(tablet.poster)} alt='' loading='lazy' className='size-full object-cover' />
					<div className='absolute inset-0 flex items-center justify-center bg-navy/20'>
						<Play size={34} />
					</div>
				</div>
			</div>

			{/* phone */}
			<div className='absolute bottom-0 left-0 w-[19%] rounded-[14px] border-[4px] border-navy bg-navy shadow-lg'>
				<div className='relative aspect-[9/19] overflow-hidden rounded-[10px]'>
					<img src={poster(phone.poster)} alt='' loading='lazy' className='size-full object-cover' />
					<div className='absolute inset-0 flex items-center justify-center bg-navy/20'>
						<Play size={26} />
					</div>
					<span className='absolute left-1/2 top-1.5 h-1 w-1/3 -translate-x-1/2 rounded-full bg-navy' />
				</div>
			</div>
		</div>
	);
}

function HistoryMock() {
	const rows = [
		{ avatar: "/avatar1.svg", title: "Night Drive", type: "Movie", date: "Oct 21, 2026" },
		{ avatar: "/avatar2.svg", title: "The Long Shift", type: "TV", date: "Oct 19, 2026" },
		{ avatar: "/avatar3.svg", title: "Ada Okafor", type: "Person", date: "Oct 14, 2026" },
	];
	return (
		<div className='card divide-y divide-line-subtle' aria-hidden='true'>
			{rows.map((row) => (
				<div key={row.title} className='flex items-center gap-4 p-4'>
					<img src={row.avatar} alt='' className='size-12 rounded-md' />
					<div className='min-w-0 flex-1'>
						<p className='truncate font-semibold text-ink-strong'>{row.title}</p>
						<p className='text-sm text-ink-faint'>{row.date}</p>
					</div>
					<span className='badge'>{row.type}</span>
					<Icon name='delete' size={20} className='text-ink-faint' />
				</div>
			))}
		</div>
	);
}

export default AuthScreen;
