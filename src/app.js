const express = require("express");
require("./db/conn");
const path = require("path");
const hbs = require("hbs");
const session = require("express-session");
const Contact = require("./models/contactdata");
const Ticket = require("./models/ticket");
const User = require("./models/user");
const port = process.env.PORT || 3000;
const app = express();

// setting a path
const static_path = path.join(__dirname, "../public");
const template_path = path.join(__dirname, "../templates/views");
const partial_path = path.join(__dirname, "../templates/partials");

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(static_path));

// Session middleware
app.use(session({
    secret: "waterland_secret_key_2024",
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60 * 24 // 24 hours
    }
}));

// Make session available to all views
app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    res.locals.isAuthenticated = req.session.user ? true : false;
    next();
});

app.set("view engine", "hbs");
app.set("views", template_path);
hbs.registerPartials(partial_path);

// Helper function to format date for display
hbs.registerHelper('formatDate', function (date) {
    return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
});

// Helper for equality check
hbs.handlebars.registerHelper('eq', function (a, b) {
    return a === b;
});

// Authentication middleware
const requireAuth = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }
    next();
};

const redirectIfAuthenticated = (req, res, next) => {
    if (req.session.user) {
        return res.redirect("/");
    }
    next();
};

// Routes

// GET Routes
app.get("/", requireAuth, (req, res) => {
    res.render("index", {
        title: "Home - WaterLand",
        user: req.session.user
    });
});

app.get("/login", redirectIfAuthenticated, (req, res) => {
    res.render("login", {
        title: "Login - WaterLand",
        error: req.query.error || null,
        success: req.query.success || null
    });
});

app.get("/register", redirectIfAuthenticated, (req, res) => {
    res.render("register", {
        title: "Register - WaterLand",
        error: req.query.error || null
    });
});

app.get("/profile", requireAuth, async (req, res) => {
    try {
        const user = await User.findById(req.session.user._id).select("-password");
        res.render("profile", {
            title: "My Profile - WaterLand",
            user: user,
            success: req.query.success || null,
            error: req.query.error || null
        });
    } catch (error) {
        console.error("Error fetching profile:", error);
        res.redirect("/?error=Failed to load profile");
    }
});

app.get("/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error("Error destroying session:", err);
        }
        res.redirect("/login");
    });
});

// Protected routes (only for authenticated users)
app.get("/about", requireAuth, (req, res) => {
    res.render("about", { title: "About - WaterLand" });
});

app.get("/service", requireAuth, (req, res) => {
    res.render("service", { title: "Services - WaterLand" });
});

app.get("/blog", requireAuth, (req, res) => {
    res.render("blog", { title: "Blog - WaterLand" });
});

app.get("/feature", requireAuth, (req, res) => {
    res.render("feature", { title: "Features - WaterLand" });
});

app.get("/team", requireAuth, (req, res) => {
    res.render("team", { title: "Team - WaterLand" });
});

app.get("/contact", requireAuth, (req, res) => {
    res.render("contact", { title: "Contact - WaterLand" });
});

// POST Routes

// Register route
app.post("/register", async (req, res) => {
    try {
        const { name, email, password, confirmPassword, phone } = req.body;

        // Check if passwords match
        if (password !== confirmPassword) {
            return res.redirect("/register?error=Passwords do not match");
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.redirect("/register?error=Email already registered");
        }

        // Create new user
        const user = new User({
            name,
            email,
            password,
            phone: phone || ""
        });

        await user.save();

        res.redirect("/login?success=Registration successful. Please login.");

    } catch (error) {
        console.error("Registration error:", error);
        let errorMessage = "Registration failed";

        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            errorMessage = messages.join(', ');
        }

        res.redirect(`/register?error=${encodeURIComponent(errorMessage)}`);
    }
});

// Login route
app.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find user by email
        const user = await User.findOne({ email }).select("+password");

        if (!user) {
            return res.redirect("/login?error=Invalid email or password");
        }

        // Check password
        const isPasswordValid = await user.comparePassword(password);

        if (!isPasswordValid) {
            return res.redirect("/login?error=Invalid email or password");
        }

        // Create session
        req.session.user = {
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        };

        // Save session
        req.session.save((err) => {
            if (err) {
                console.error("Session save error:", err);
                return res.redirect("/login?error=Login failed");
            }
            res.redirect("/");
        });

    } catch (error) {
        console.error("Login error:", error);
        res.redirect("/login?error=Login failed");
    }
});

// Update profile route
app.post("/update-profile", requireAuth, async (req, res) => {
    try {
        const { name, phone, address } = req.body;
        const userId = req.session.user._id;

        // Find and update user
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            {
                name,
                phone,
                address,
                updatedAt: Date.now()
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!updatedUser) {
            return res.redirect("/profile?error=User not found");
        }

        // Update session with new name
        req.session.user.name = updatedUser.name;

        res.redirect("/profile?success=Profile updated successfully");

    } catch (error) {
        console.error("Profile update error:", error);
        let errorMessage = "Profile update failed";

        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            errorMessage = messages.join(', ');
        }

        res.redirect(`/profile?error=${encodeURIComponent(errorMessage)}`);
    }
});

// POST route for contact form
app.post("/contact", requireAuth, async (req, res) => {
    try {
        const contactDetails = new Contact({
            name: req.body.name,
            email: req.body.email,
            subject: req.body.subject,
            message: req.body.message
        });

        await contactDetails.save();
        res.redirect("/?success=Thank you! Your message has been sent successfully.");
    }
    catch (error) {
        console.error("Error saving contact data:", error);
        res.redirect("/contact?error=Failed to send message. Please try again.");
    }
});

// Ticket booking POST route
app.post("/book-ticket", requireAuth, async (req, res) => {
    try {
        const ticketData = new Ticket({
            name: req.body.name,
            email: req.body.email,
            phone: req.body.phone,
            package: req.body.package,
            date: req.body.date,
            guests: req.body.guests,
            userId: req.session.user._id // Link booking to user
        });

        const savedTicket = await ticketData.save();

        const bookingDetails = {
            bookingId: savedTicket._id,
            name: savedTicket.name,
            email: savedTicket.email,
            package: savedTicket.package,
            date: savedTicket.date,
            guests: savedTicket.guests,
            bookingDate: savedTicket.bookingDate
        };

        res.render("booking-confirmation", {
            title: "Booking Confirmation",
            booking: bookingDetails,
            success: true
        });

    } catch (error) {
        console.error("Error booking ticket:", error);

        const errorTypes = {
            hasNameError: false,
            hasEmailError: false,
            hasPhoneError: false,
            hasPackageError: false,
            hasDateError: false,
            hasGuestsError: false
        };

        if (error.name === 'ValidationError') {
            const errorMessages = Object.values(error.errors).map(err => err.message);
            const combinedError = errorMessages.join(', ');

            errorTypes.hasNameError = combinedError.includes('Name') || combinedError.includes('name');
            errorTypes.hasEmailError = combinedError.includes('Email') || combinedError.includes('email');
            errorTypes.hasPhoneError = combinedError.includes('Phone') || combinedError.includes('phone');
            errorTypes.hasPackageError = combinedError.includes('Package') || combinedError.includes('package');
            errorTypes.hasDateError = combinedError.includes('Date') || combinedError.includes('date');
            errorTypes.hasGuestsError = combinedError.includes('guest') || combinedError.includes('Guest');

            return res.render("booking-confirmation", {
                title: "Booking Error",
                error: combinedError,
                errorTypes: errorTypes,
                success: false,
                formData: req.body
            });
        }

        res.render("booking-confirmation", {
            title: "Booking Error",
            error: "Failed to book ticket. Please try again.",
            errorTypes: {},
            success: false,
            formData: req.body
        });
    }
});

// Add a redirect for unauthenticated access to home
app.get("/", (req, res) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }
    res.render("index", {
        title: "Home - WaterLand",
        user: req.session.user
    });
});

// Error handling middleware
app.use((req, res, next) => {
    res.status(404).render("404", {
        title: "404 - Page Not Found",
        isAuthenticated: req.session.user ? true : false
    });
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});