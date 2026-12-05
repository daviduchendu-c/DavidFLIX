import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuthStore } from "../store/authUser";
import AuthLayout from "../components/AuthLayout";

const ResetPasswordPage = () => {
	const { token } = useParams();
	const navigate = useNavigate();

	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");

	const { resetPassword, isResettingPassword } = useAuthStore();

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (password !== confirmPassword) {
			toast.error("Passwords don't match");
			return;
		}
		if (await resetPassword(token, password)) navigate("/login");
	};

	return (
		<AuthLayout
			eyebrow='Account help'
			title='Choose a new password'
			footer={
				<>
					Link expired?{" "}
					<Link to={"/forgot-password"} className='font-semibold text-link hover:text-link-hover'>
						Send a new one
					</Link>
				</>
			}
		>
			<form className='space-y-5' onSubmit={handleSubmit}>
				<div>
					<label htmlFor='password' className='field-label'>
						New password
					</label>
					<input
						type='password'
						className='field'
						placeholder='At least 6 characters'
						id='password'
						autoComplete='new-password'
						required
						minLength={6}
						value={password}
						onChange={(e) => setPassword(e.target.value)}
					/>
				</div>

				<div>
					<label htmlFor='confirmPassword' className='field-label'>
						Confirm password
					</label>
					<input
						type='password'
						className='field'
						placeholder='Type it again'
						id='confirmPassword'
						autoComplete='new-password'
						required
						minLength={6}
						value={confirmPassword}
						onChange={(e) => setConfirmPassword(e.target.value)}
					/>
				</div>

				<button className='btn-primary w-full' disabled={isResettingPassword}>
					{isResettingPassword ? "Saving…" : "Update password"}
				</button>
			</form>
		</AuthLayout>
	);
};
export default ResetPasswordPage;
