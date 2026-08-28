const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

const dataDir = path.join(__dirname, "data");
const dataFile = path.join(dataDir, "coordinates.json");
const visitsFile = path.join(dataDir, "visits.json");

// Création du dossier data
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

// Création des fichiers
if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, "[]", "utf8");
}

if (!fs.existsSync(visitsFile)) {
    fs.writeFileSync(visitsFile, "[]", "utf8");
}

app.use(express.json());

// Récupérer l'adresse IP de connexion
function getClientIP(req) {
    const forwarded = req.headers["x-forwarded-for"];

    if (forwarded) {
        return forwarded.split(",")[0].trim();
    }

    return req.socket.remoteAddress || "inconnue";
}

// Enregistrer une visite de la page d'accueil
app.use((req, res, next) => {
    if (req.method === "GET" && req.path === "/") {
        try {
            const ip = getClientIP(req);

            const visits = JSON.parse(
                fs.readFileSync(visitsFile, "utf8")
            );

            visits.push({
                ip: ip,
                date: new Date().toISOString()
            });

            fs.writeFileSync(
                visitsFile,
                JSON.stringify(visits, null, 2),
                "utf8"
            );

            console.log("Visite reçue - IP :", ip);
        } catch (error) {
            console.error("Erreur visite :", error);
        }
    }

    next();
});

// Fichiers publics
app.use(express.static(path.join(__dirname, "public")));

// ===============================
// GPS EXISTANT
// ===============================

app.post("/api/click", (req, res) => {
    try {
        const data = JSON.parse(
            fs.readFileSync(dataFile, "utf8")
        );

        data.push({
            bouton: req.body.button || "inconnu",
            latitude: Number(req.body.latitude),
            longitude: Number(req.body.longitude),
            accuracy: Number(req.body.accuracy),
            date: new Date().toISOString()
        });

        fs.writeFileSync(
            dataFile,
            JSON.stringify(data, null, 2),
            "utf8"
        );

        console.log("GPS reçu :", {
            latitude: req.body.latitude,
            longitude: req.body.longitude,
            accuracy: req.body.accuracy
        });

        res.json({
            success: true
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            error: "Erreur lors de l'enregistrement"
        });
    }
});

app.get("/api/positions", (req, res) => {
    try {
        const data = JSON.parse(
            fs.readFileSync(dataFile, "utf8")
        );

        res.json(data);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: "Impossible de récupérer les positions"
        });
    }
});

app.delete("/api/positions", (req, res) => {
    try {
        fs.writeFileSync(dataFile, "[]", "utf8");

        res.json({
            success: true
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false
        });
    }
});

// ===============================
// VISITES / IP
// ===============================

app.get("/api/visits", (req, res) => {
    try {
        const visits = JSON.parse(
            fs.readFileSync(visitsFile, "utf8")
        );

        res.json(visits);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: "Impossible de récupérer les visites"
        });
    }
});

app.delete("/api/visits", (req, res) => {
    try {
        fs.writeFileSync(
            visitsFile,
            "[]",
            "utf8"
        );

        res.json({
            success: true
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false
        });
    }
});

// ===============================
// ADMIN
// ===============================

app.get("/admin", (req, res) => {
    res.sendFile(
        path.join(__dirname, "public", "admin.html")
    );
});

// ===============================
// SERVEUR
// ===============================

app.listen(PORT, () => {
    console.log("Serveur lancé sur http://localhost:" + PORT);
    console.log("Administration : http://localhost:" + PORT + "/admin");
});
