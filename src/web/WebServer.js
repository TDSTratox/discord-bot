import express from 'express';

class WebServer {
  constructor(client, db) {
    this.client = client;
    this.db = db;
    this.app = express();
    this.port = process.env.WEB_PORT || 3000;
    
    this.setupMiddleware();
    this.setupRoutes();
  }

  setupMiddleware() {
    this.app.use(express.json());
    this.app.use(express.static('public'));
  }

  setupRoutes() {
    // Home
    this.app.get('/', (req, res) => {
      res.json({
        status: 'online',
        bot: this.client.user.tag,
        version: '2.0.0'
      });
    });

    // Stats
    this.app.get('/api/stats', async (req, res) => {
      try {
        const [users] = await this.db.pool.execute('SELECT COUNT(*) as count FROM users');
        const [tickets] = await this.db.pool.execute('SELECT COUNT(*) as count FROM tickets WHERE status = "open"');
        const [sanctions] = await this.db.pool.execute('SELECT COUNT(*) as count FROM sanctions WHERE is_active = TRUE');

        const fivemStatus = await this.client.fivem.getServerStatus();

        res.json({
          users: users[0].count,
          openTickets: tickets[0].count,
          activeSanctions: sanctions[0].count,
          fivem: fivemStatus
        });
      } catch (error) {
        res.status(500).json({ error: 'Erreur serveur' });
      }
    });

    // Tickets
    this.app.get('/api/tickets', async (req, res) => {
      try {
        const [tickets] = await this.db.pool.execute(
          'SELECT * FROM tickets ORDER BY created_at DESC LIMIT 50'
        );
        res.json(tickets);
      } catch (error) {
        res.status(500).json({ error: 'Erreur serveur' });
      }
    });

    // Logs
    this.app.get('/api/logs', async (req, res) => {
      try {
        const type = req.query.type || null;
        const logs = await this.db.getLogs({ type }, 100);
        res.json(logs);
      } catch (error) {
        res.status(500).json({ error: 'Erreur serveur' });
      }
    });
  }

  async start() {
    return new Promise((resolve, reject) => {
      this.server = this.app.listen(this.port, () => {
        console.log(`Web server listening on port ${this.port}`);
        resolve();
      }).on('error', reject);
    });
  }

  stop() {
    if (this.server) {
      this.server.close();
    }
  }
}

export default WebServer;
