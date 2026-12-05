 import mongoose from  'mongoose';

 const userSchema = new mongoose.Schema({
     username: {
         type: String,
         required: true,
            unique: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
        },
        password: {
            type: String,
            required: true,
        },
        image: {
            type: String,
            default: '',
        },  
        searchHistory: {
            type: Array,
            default: []
        },
        // SHA-256 of the emailed reset token; the raw token is never stored
        resetPasswordToken: String,
        resetPasswordExpiresAt: Date,
    })

    const User = mongoose.model('User', userSchema);

    export default User;