import { Link } from "react-router-dom";

// Wordmark only. The round badge (logo-mark.svg) is kept for the favicon and
// app icon, not shown on pages. `compact` is the smaller size for headers that
// also carry icon buttons.
const Logo = ({ to = "/", size = "md", compact = false }) => {
	const wordClass =
		size === "lg" ? "h-5 sm:h-7" : compact ? "h-3.5 sm:h-5" : "h-4 sm:h-5";

	return (
		<Link to={to} className='flex shrink-0 items-center' aria-label='WorldFLIX home'>
			{/* Ink wordmark on light surfaces, off-white wordmark inside any .iwd-dark scope. */}
			<img src='/logo-light.svg' alt='WorldFLIX' className={`${wordClass} w-auto dark:hidden`} />
			<img src='/logo.svg' alt='WorldFLIX' className={`${wordClass} hidden w-auto dark:block`} />
		</Link>
	);
};
export default Logo;
