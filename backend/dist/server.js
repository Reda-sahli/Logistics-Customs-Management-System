"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const db_1 = require("./db");
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const clients_routes_1 = __importDefault(require("./routes/clients.routes"));
const services_routes_1 = __importDefault(require("./routes/services.routes"));
const invoices_routes_1 = __importDefault(require("./routes/invoices.routes"));
const repertoire_routes_1 = __importDefault(require("./routes/repertoire.routes"));
const shipping_records_routes_1 = __importDefault(require("./routes/shipping-records.routes"));
const users_routes_1 = __importDefault(require("./routes/users.routes"));
const settings_routes_1 = __importDefault(require("./routes/settings.routes"));
const reports_routes_1 = __importDefault(require("./routes/reports.routes"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
// Middleware
app.use((0, cors_1.default)({
    origin: 'http://localhost:5173',
    credentials: true
}));
app.use(express_1.default.json());
// Routes mapping
app.use('/api/auth', auth_routes_1.default);
app.use('/api/clients', clients_routes_1.default);
app.use('/api/services', services_routes_1.default);
app.use('/api/invoices', invoices_routes_1.default);
app.use('/api/repertoire', repertoire_routes_1.default);
app.use('/api/shipping-records', shipping_records_routes_1.default);
app.use('/api/users', users_routes_1.default);
app.use('/api/settings', settings_routes_1.default);
app.use('/api/reports', reports_routes_1.default);
// Base route
app.get('/', (req, res) => {
    res.json({ message: 'Excel Clearance Express API' });
});
// Start server after DB initialization
async function startServer() {
    try {
        await (0, db_1.initDb)();
        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    }
    catch (err) {
        console.error('Failed to start server:', err);
        process.exit(1);
    }
}
startServer();
