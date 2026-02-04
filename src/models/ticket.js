const mongoose = require("mongoose");
const validator = require("validator");

const ticketSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name is required"],
        minLength: [3, "Name must be at least 3 characters long"],
        trim: true
    },
    email: {
        type: String,
        required: [true, "Email is required"],
        validate: {
            validator: function (value) {
                return validator.isEmail(value);
            },
            message: "Invalid email address"
        },
        trim: true,
        lowercase: true
    },
    phone: {
        type: String,
        required: [true, "Phone number is required"],
        minLength: [10, "Phone number must be at least 10 digits"],
        trim: true
    },
    package: {
        type: String,
        required: [true, "Package selection is required"],
        enum: {
            values: ["Family Packages", "Basic Packages", "Premium Packages"],
            message: "Please select a valid package"
        }
    },
    date: {
        type: Date,
        required: [true, "Date is required"],
        validate: {
            validator: function (value) {
                return value > new Date();
            },
            message: "Booking date must be in the future"
        }
    },
    guests: {
        type: Number,
        required: [true, "Number of guests is required"],
        min: [1, "At least 1 guest is required"],
        max: [20, "Maximum 20 guests per booking"]
    },
    bookingDate: {
        type: Date,
        default: Date.now
    },
    status: {
        type: String,
        enum: ["pending", "confirmed", "cancelled"],
        default: "pending"
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
});

const Ticket = mongoose.model("Ticket", ticketSchema);
module.exports = Ticket;