import crypto from 'crypto';
import bcryptjs from 'bcryptjs';
import User from '../model/user.model.js';
import { ENV_VAR } from '../config/envVars.js';
import { generateTokenAndSetCookie } from '../utils/generateToken.js';
import { sendEmail } from '../utils/sendEmail.js';

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const escapeHtml = (str) => String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const safeUser = (user) => ({ ...user._doc, password: "", resetPasswordToken: undefined, resetPasswordExpiresAt: undefined });

export async function signup(req, res) {
    try{
        const { username, email, password } = req.body || {};
         
        if (!username || !email || !password) {
            return res.status(400).json({ success: false, message: 'Please provide username, email, and password' });
        }
        const emailregex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailregex.test(email)) {
            return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
        }
        if (password.length < 6) {
            return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
        }
        const existingUserByEmail = await User.findOne({ email: email });
        if (existingUserByEmail) {
            return res.status(400).json({ success: false, message: 'Email already exists' });
        }
        const existingUserByUsername = await User.findOne({ username: username });
        if (existingUserByUsername) {
            return res.status(400).json({ success: false, message: 'Username already exists' });
        }

        const PROFILE_PIC = ["/avatar1.svg","/avatar2.svg","/avatar3.svg"];

        const image = PROFILE_PIC[Math.floor(Math.random() * PROFILE_PIC.length)];

        const salt = await bcryptjs.genSalt(10);
        const hashedPassword = await bcryptjs.hash(password, salt);

        const newUser = new User({
            username,
            email,
            password: hashedPassword,
            image
        });

            generateTokenAndSetCookie(newUser._id, res);
           await newUser.save();
           res.status(201).json({ success: true, user: safeUser(newUser) });
    
    }
    catch(error) {
        console.error('Error occurred while signing up:', error.message);
        res.status(500).json({ success: false, message: 'Error occurred while signing up' });
    }
}
export async function login(req, res) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }
     const user = await User.findOne({ email: email });
  if (!user) {
    return res.status(400).json({ success: false, message: 'Invalid Credentials ' });
  }
  const isPasswordCorrect = await bcryptjs.compare(password, user.password);
  if (!isPasswordCorrect) {
    return res.status(400).json({ success: false, message: 'Invalid Credentials ' });
  }
  generateTokenAndSetCookie(user._id, res);
  res.status(200).json({ success: true, user: safeUser(user) });

  
} catch (error) {
    console.error('Error occurred while logging in:', error.message);
    res.status(500).json({ success: false, message: 'Error occurred while logging in' });
  }
}

export async function logout(req, res) {
    try {
        res.clearCookie('jwt-davidflix');
        res.status(200).json({ success: true, message: 'Logged out successfully' });  

    }catch (error) {
        console.error('Error occurred while logging out:', error.message);
        res.status(500).json({ success: false, message: 'Error occurred while logging out' });
    }}

export async function authCheck(req, res) {
    try {
        res.status(200).json({ success: true, user: req.user });
    } catch (error) {
        console.error('Error occurred while checking auth:', error.message);
        res.status(500).json({ success: false, message: 'Error occurred while checking auth' });
    }
}

export async function forgotPassword(req, res) {
    try {
        const { email } = req.body || {};
        if (!email) {
            return res.status(400).json({ success: false, message: 'Please provide your email' });
        }

        // Same answer whether or not the account exists, so this can't be used to probe for emails
        const genericResponse = { success: true, message: 'If an account exists for that email, a reset link is on its way' };

        const user = await User.findOne({ email: email });
        if (!user) {
            return res.status(200).json(genericResponse);
        }

        const resetToken = crypto.randomBytes(32).toString('hex');
        user.resetPasswordToken = hashToken(resetToken);
        user.resetPasswordExpiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
        await user.save();

        const resetUrl = `${ENV_VAR.CLIENT_URL}/reset-password/${resetToken}`;
        await sendEmail({
            to: user.email,
            subject: 'Reset your WorldFLIX password',
            text: `Hi ${user.username},

Use this link to choose a new password. It expires in 1 hour.

${resetUrl}

If you didn't ask for this, you can ignore this email.`,
            html: `<p>Hi ${escapeHtml(user.username)},</p><p>Use the link below to choose a new password. It expires in 1 hour.</p><p><a href="${resetUrl}">Reset my password</a></p><p>If you didn't ask for this, you can ignore this email.</p>`,
        });

        res.status(200).json(genericResponse);
    } catch (error) {
        console.error('Error occurred while requesting password reset:', error.message);
        res.status(500).json({ success: false, message: 'Error occurred while requesting password reset' });
    }
}

export async function resetPassword(req, res) {
    try {
        const { token } = req.params;
        const { password } = req.body || {};

        if (!password || password.length < 6) {
            return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
        }

        const user = await User.findOne({
            resetPasswordToken: hashToken(token),
            resetPasswordExpiresAt: { $gt: new Date() },
        });
        if (!user) {
            return res.status(400).json({ success: false, message: 'This reset link is invalid or has expired' });
        }

        const salt = await bcryptjs.genSalt(10);
        user.password = await bcryptjs.hash(password, salt);
        user.resetPasswordToken = undefined;
        user.resetPasswordExpiresAt = undefined;
        await user.save();

        res.status(200).json({ success: true, message: 'Password updated' });
    } catch (error) {
        console.error('Error occurred while resetting password:', error.message);
        res.status(500).json({ success: false, message: 'Error occurred while resetting password' });
    }
}
