import { useEffect, useRef, useState } from "react";
import { useContentStore } from "../store/content";
import Navbar from "../components/Navbar";
import Icon from "../components/Icon";
import toast from "react-hot-toast";
import axios from "axios";
import { SMALL_IMG_BASE_URL } from "../utils/constants";
import { Link } from "react-router-dom";

const TABS = [
	{ value: "movie", label: "Movies", placeholder: "Search for a movie" },
	{ value: "tv", label: "TV shows", placeholder: "Search for a TV show" },
	{ value: "person", label: "People", placeholder: "Search for an actor or director" },
];

// Live results start after this many characters, once typing pauses for DEBOUNCE_MS.
const MIN_CHARS = 2;
const DEBOUNCE_MS = 280;

const SearchPage = () => {
	const [activeTab, setActiveTab] = useState("movie");
	const [searchTerm, setSearchTerm] = useState("");
	const [isSearching, setIsSearching] = useState(false);
	// The query the visible results belong to, so the status line never lies.
	const [resultsFor, setResultsFor] = useState("");

	const [results, setResults] = useState([]);
	const { setContentType } = useContentStore();
	const requestRef = useRef(null);

	const runSearch = async (term, tab, { record }) => {
		requestRef.current?.abort();
		const controller = new AbortController();
		requestRef.current = controller;
		setIsSearching(true);
		const q = encodeURIComponent(term);
		// Submitting saves the top hit to history; typing only previews.
		const url = record ? `/api/v1/search/${tab}/${q}` : `/api/v1/search/suggest/${tab}/${q}`;
		try {
			const res = await axios.get(url, { signal: controller.signal });
			setResults(res.data.content || []);
			setResultsFor(term);
		} catch (error) {
			if (axios.isCancel(error)) return;
			setResults([]);
			setResultsFor(term);
			if (error.response?.status !== 404) toast.error("Search failed. Try again in a moment.");
		} finally {
			if (requestRef.current === controller) setIsSearching(false);
		}
	};

	// Live results while typing.
	useEffect(() => {
		const term = searchTerm.trim();
		if (term.length < MIN_CHARS) {
			requestRef.current?.abort();
			setResults([]);
			setResultsFor("");
			setIsSearching(false);
			return;
		}
		const timer = setTimeout(() => runSearch(term, activeTab, { record: false }), DEBOUNCE_MS);
		return () => clearTimeout(timer);
	}, [searchTerm, activeTab]);

	useEffect(() => () => requestRef.current?.abort(), []);

	const handleTabClick = (tab) => {
		setActiveTab(tab);
		if (tab !== "person") setContentType(tab);
	};

	// Opening a result counts as a search: save that exact title to history.
	const saveToHistory = (result) => {
		axios
			.post("/api/v1/search/history", {
				id: result.id,
				title: result.title || result.name,
				image: result.poster_path || result.profile_path || null,
				searchType: activeTab,
			})
			.catch(() => {});
	};

	const handleSearch = (e) => {
		e.preventDefault();
		const term = searchTerm.trim();
		if (!term) return;
		runSearch(term, activeTab, { record: true });
	};

	const activePlaceholder = TABS.find((t) => t.value === activeTab).placeholder;

	return (
		<div className='min-h-screen bg-surface-page text-ink-strong'>
			<Navbar />
			<div className='mx-auto max-w-layout px-4 py-12 md:px-8'>
				<p className='eyebrow mb-4'>Search</p>
				<h1 className='font-expanded mb-8 text-[clamp(26px,3.4vw,38px)]'>Find something to watch</h1>

				<div className='mb-6 flex gap-6 border-b border-line-subtle' role='tablist'>
					{TABS.map((tab) => (
						<button
							key={tab.value}
							role='tab'
							aria-selected={activeTab === tab.value}
							className={`tab ${activeTab === tab.value ? "tab-active" : ""}`}
							onClick={() => handleTabClick(tab.value)}
						>
							{tab.label}
						</button>
					))}
				</div>

				<form className='mb-12 flex max-w-2xl gap-3' onSubmit={handleSearch}>
					<label htmlFor='search' className='sr-only'>
						{activePlaceholder}
					</label>
					<div className='relative flex-1'>
						<Icon
							name='search'
							size={20}
							className='pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint'
						/>
						<input
							id='search'
							type='search'
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							onKeyDown={(e) => e.key === "Escape" && setSearchTerm("")}
							placeholder={activePlaceholder}
							autoFocus
							autoComplete='off'
							className='field pl-11 pr-11 [&::-webkit-search-cancel-button]:hidden'
						/>
						{isSearching ? (
							<span
								className='absolute right-3.5 top-1/2 size-5 -translate-y-1/2 animate-spin rounded-full border-2 border-line border-t-azure'
								aria-hidden='true'
							/>
						) : (
							searchTerm && (
								<button
									type='button'
									onClick={() => setSearchTerm("")}
									className='absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-sm text-ink-faint hover:text-ink-strong'
									aria-label='Clear search'
								>
									<Icon name='close' size={20} />
								</button>
							)
						)}
					</div>
					<button className='btn-primary' disabled={!searchTerm.trim()} aria-label='Search'>
						<Icon name='search' size={20} />
						<span className='hidden sm:inline'>Search</span>
					</button>
				</form>

				<p className='-mt-8 mb-8 min-h-6 text-sm text-ink-faint' aria-live='polite'>
					{searchTerm.trim().length > 0 && searchTerm.trim().length < MIN_CHARS
						? "Keep typing…"
						: resultsFor
							? results.length
								? `${results.length} result${results.length === 1 ? "" : "s"} for “${resultsFor}”. Open one, or press Enter, to save it to your history.`
								: `No matches for “${resultsFor}”. Check the spelling or try another category.`
							: "Results appear as you type."}
				</p>

				<div
					className={`grid grid-cols-2 gap-6 transition-opacity duration-fast sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 ${
						isSearching ? "opacity-60" : ""
					}`}
				>
					{results.map((result) => {
						if (!result.poster_path && !result.profile_path) return null;

						if (activeTab === "person") {
							return (
								<div key={result.id}>
									<img
										src={SMALL_IMG_BASE_URL + result.profile_path}
										alt={result.name}
										loading='lazy'
										className='aspect-[2/3] w-full rounded-md border border-line-subtle object-cover'
									/>
									<h2 className='mt-2 truncate text-base'>{result.name}</h2>
									<p className='text-sm text-ink-faint'>{result.known_for_department}</p>
								</div>
							);
						}

						return (
							<Link
								key={result.id}
								to={"/watch/" + result.id}
								onClick={() => {
									setContentType(activeTab);
									saveToHistory(result);
								}}
								className='group'
							>
								<div className='overflow-hidden rounded-md border border-line-subtle'>
									<img
										src={SMALL_IMG_BASE_URL + result.poster_path}
										alt={result.title || result.name}
										loading='lazy'
										className='aspect-[2/3] w-full object-cover transition-transform duration-slow ease-out group-hover:scale-105'
									/>
								</div>
								<h2 className='mt-2 truncate text-base text-ink-body group-hover:text-ink-strong'>
									{result.title || result.name}
								</h2>
								<p className='text-sm text-ink-faint'>
									{(result.release_date || result.first_air_date || "").split("-")[0]}
								</p>
							</Link>
						);
					})}
				</div>
			</div>
		</div>
	);
};
export default SearchPage;
