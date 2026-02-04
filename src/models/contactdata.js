const mongoose = require("mongoose");
const validator = require("validator");
const contactData = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        minLength: 3
    },
    email: {
        type: String,
        required: true,
        validate(value) {
            if (!validator.isEmail(value)) {
                throw new Error("invalid email id");
            }
        }
    },
    subject: {
        type: String,
        required: true,
        minLength: 3
    },
    message: {
        type: String,
        required: true,
        minLength: 3
    }
});
const Contact = mongoose.model("Contact", contactData);
module.exports = Contact;