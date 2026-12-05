import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../store/authUser";
import AuthLayout from "../components/AuthLayout";

const ForgotPasswordPage = () => {
	const [email, setEmail] = useState("");
	const [sent, setSent] = useState(false);

	const { forgotPassword, isSendingReset } = useAuthStore();

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (await forgotPassword(email)) setSent(true);
	};

	return (
		<AuthLayout
			eyebrow='Account help'
			title='Reset your password'
			footer={
				<>
					Remembered it?{" "}
					<Link to={"/login"} className='font-semibold text-link hover:text-link-hover'>
						Back to sign in
					</Link>
				</>
			}
		>
			{sent ? (
				<div className='space-y-3 text-ink-body'>
					<p>
						If an account exists for <span className='font-semibold text-ink-strong'>{email}</span>, we&apos;ve
						sent a link to reset your password. It expires in 1 hour.
					</p>
					<p>
						Don&apos;t see it within a few minutes? Check your spam or junk folder, and mark it as not spam so
						future emails land in your inbox.
					</p>
				</div>
			) : (
				<form className='space-y-5' onSubmit={handleSubmit}>
					<p className='text-ink-body'>Enter the email you signed up with and we&apos;ll send you a reset link.</p>
					<div>
						<label htmlFor='email' className='field-label'>
							Email
						</label>
						<input
							type='email'
							className='field'
							placeholder='you@example.com'
							id='email'
							autoComplete='email'
							required
							value={email}
							onChange={(e) => setEmail(e.target.value)}
						/>
					</div>

					<button className='btn-primary w-full' disabled={isSendingReset}>
						{isSendingReset ? "Sending…" : "Send reset link"}
					</button>
				</form>
			)}
		</AuthLayout>
	);
};
export default ForgotPasswordPage;
