import { Suspense, lazy, useCallback, useEffect, useState } from "react";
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
		art: (showcase) => <SearchMock items={showcase} />,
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
		body: "DavidFLIX runs in the browser on your phone, tablet, laptop and TV. Sign in once and pick up where you left off.",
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
							alt='DavidFLIX home screen on a TV'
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

// Shows real trending posters once the showcase has loaded, typed as if searched.
function SearchMock({ items }) {
	const picks = (items || []).filter((item) => item.poster).slice(0, 3);
	const query = picks[0]?.title.toLowerCase() || "night drive";

	return (
		<div className='card p-6' aria-hidden='true'>
			<div className='mb-5 flex gap-5 border-b border-line-subtle text-sm'>
				<span className='tab tab-active'>Movies</span>
				<span className='tab'>TV shows</span>
				<span className='tab'>People</span>
			</div>
			<div className='flex items-center gap-2 rounded-md border border-azure bg-surface-sunken px-3.5 py-3'>
				<Icon name='search' size={20} className='text-ink-faint' />
				<span className='truncate text-ink-strong'>{query}</span>
				<span className='ml-0.5 h-5 w-px shrink-0 animate-pulse bg-azure' />
			</div>
			<div className='mt-5 grid grid-cols-3 gap-3'>
				{picks.length
					? picks.map((item) => (
							<div key={item.id} className='min-w-0'>
								<img
									src={"https://image.tmdb.org/t/p/w342" + item.poster}
									alt=''
									loading='lazy'
									className='aspect-[2/3] w-full rounded-sm border border-line-subtle object-cover'
								/>
								<p className='mt-2 truncate text-sm font-semibold text-ink-body'>{item.title}</p>
							</div>
					  ))
					: [0, 1, 2].map((i) => <div key={i} className='shimmer aspect-[2/3] rounded-sm' />)}
			</div>
		</div>
	);
}

// Laptop, tablet and phone, each showing a real trending title. Falls back to
// the flat illustration until the showcase has art.
function DevicesMock({ items }) {
	const art = (items || []).filter((item) => item.backdrop && item.poster);
	if (art.length < 7) {
		return <img src='/illustrations/devices.svg' alt='DavidFLIX on a laptop, tablet and phone' className='w-full' />;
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
		<div className='relative mx-auto aspect-[5/4] w-full max-w-xl' role='img' aria-label='DavidFLIX on a laptop, tablet and phone'>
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
