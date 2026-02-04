const mongoose = require("mongoose");
// creating a database
mongoose.connect("mongodb://127.0.0.1:27017/waterland").then(() => {
    console.log("Connection Succeesfully");
}).catch((error) => {
    console.log(error);
});