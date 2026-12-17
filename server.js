
const express = require("express");
const { SerialPort } = require("serialport");

const app = express();
const PORT = 5000;

const z1serial = new SerialPort({
    path: "COM23",
    baudRate: 9600
});

let buffer = "";
let latestWeight = "0.0";

z1serial.on("open", () => {
    console.log("COM16 opened successfully");
});

z1serial.on("data", (data) => {

    buffer += data.toString("latin1");

    let startIndex;

    while ((startIndex = buffer.indexOf("\x02")) !== -1) {

        buffer = buffer.substring(startIndex);

        const endIndex = buffer.indexOf("\r");

        if (endIndex === -1) break;

        
        const frame = buffer.substring(1, endIndex).trim();

        //console.log("Complete Frame:", JSON.stringify(frame));

        const match = frame.match(/^([+-])\s*0\s+(\d{6})\d{6}$/);

        if (match) {
            const sign = match[1];
            const rawWeight = parseInt(match[2], 10);

            const weight = rawWeight / 10;

            latestWeight = (
                sign === "-" ? -weight : weight
            ).toFixed(1);

            console.log("Actual Weight:", latestWeight);
        }

        buffer = buffer.substring(endIndex + 1);

    }
});

z1serial.on("error", (err) => {
    console.error("Serial Error:", err.message);
});

app.get("/getWeight", (req, res) => {
    res.json({
        weight: latestWeight
    });
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}/getWeight`);
});
