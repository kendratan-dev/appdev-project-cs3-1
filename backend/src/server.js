require("dotenv").config();
const express = require("express");
const cors = require("cors");
const appointmentsRouter = require("./routes/appointments");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    status: "ok",
    service: "kalinga-queue-backend",
    endpoints: ["/api/health", "/api/appointments"],
  });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "kalinga-queue-backend" });
});

app.use("/api/appointments", appointmentsRouter);

app.listen(PORT, () => {
  console.log(`Backend API running at http://localhost:${PORT}`);
});