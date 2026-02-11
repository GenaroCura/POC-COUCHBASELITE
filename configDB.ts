import {
    SessionAuthenticator,
    CblReactNativeEngine,
    CollectionConfiguration,
    Database,
    DatabaseConfiguration,
    Replicator,
    ReplicatorConfiguration,
    ReplicatorType,
    URLEndpoint,
    LogDomain,
    LogLevel,
    LogSinks,
    ListenerToken
} from 'cbl-reactnative';


// Servicio principal para manejar la Base de Datos Couchbase Lite
export class DatabaseService {
    private database: Database | undefined;
    private replicator: Replicator | undefined;
    private replicatorListenerToken: ListenerToken | undefined;
    private engine: CblReactNativeEngine | undefined;

    constructor() {
        this.engine = new CblReactNativeEngine();
    }

    public async initializeDatabase(): Promise<void> {
        try {
            //Para loguear todo en la consola (errores de red, internos de la bdd, etc)
            await LogSinks.setConsole({
                level: LogLevel.VERBOSE,
                domains: [LogDomain.ALL]
            });

            await this.setupDatabase();

            const path = await this.database?.getPath();
            console.log(`Database Setup with path: ${path}`);

            // Asegurar que no haya un replicador previo corriendo
            await this.stopReplicator();

        } catch (error) {
            console.error('Error initializing database:', error);
            throw error;
        }
    }

    // CONFIGURACIÓN LOCAL: Crea/Abre la base de datos en el celular y sus colecciones
    private async setupDatabase(): Promise<void> {
        if (this.database) {
            try { await this.database.close(); } catch (e) { console.warn("Error closing prev DB", e); }
        }

        const dc = new DatabaseConfiguration();

        this.database = new Database('dblocal', dc);
        await this.database.open();

        await this.database.createCollection('athletes', 'infoathletes');
    }

    public async startReplication(sessionId: string, channels: string[], username?: string): Promise<void> {
        const athleteCollection = await this.database?.collection('athletes', 'infoathletes');

        if (athleteCollection) {
            const targetUrl = 'wss://e9vfdto67ftcakil.apps.cloud.couchbase.com/athletespoc';
            const endpoint = new URLEndpoint(targetUrl);

            const auth = new SessionAuthenticator(sessionId);

            const athleteConfig = new CollectionConfiguration(athleteCollection);
            athleteConfig.setChannels(channels);

            const config = new ReplicatorConfiguration([athleteConfig], endpoint);
            config.setAuthenticator(auth);
            config.setReplicatorType(ReplicatorType.PUSH_AND_PULL);
            config.setContinuous(true);

            config.setAcceptOnlySelfSignedCerts(false);

            // Detener anterior si existe
            await this.stopReplicator();

            this.replicator = await Replicator.create(config);

            this.replicatorListenerToken = await this.replicator.addChangeListener((change) => {
                try {
                    const status = change.status;
                    console.log(`Replicator Status: ${status.getActivityLevel()}`);
                    if (status.getError()) {
                        console.error(`Replication Error: ${status.getError()}`);
                    }
                } catch (e) {
                    console.log('Replicator listener event ignored');
                }
            });

            const token = await this.replicator.addDocumentChangeListener((replication) => {
                if (replication.isPush) {
                    console.log(`⬆️ Pushed ${replication.documents.length} docs: ${replication.documents.map(d => d.id).join(', ')}`);
                } else {
                    console.log(`⬇️ Pulled ${replication.documents.length} docs: ${replication.documents.map(d => d.id).join(', ')}`);
                }
            });

            await this.replicator.start(false);
            if (username) {
                console.log(`Replication started for user: ${username} with session`);
            } else {
                console.log(`Replication started with session`);
            }

        } else {
            throw new Error("Required collections not found in scope 'infoathletes'");
        }
    }
    public async stopReplicator(): Promise<void> {
        if (this.replicatorListenerToken) {
            if (!this.replicatorListenerToken.isRemoved()) {
                try {
                    await this.replicatorListenerToken.remove();
                } catch (e) {
                    console.warn('Error removing replicator listener:', e);
                }
            }
            this.replicatorListenerToken = undefined;
        }

        // 2. Detener el replicador
        if (this.replicator) {
            await this.replicator.stop();
            this.replicator = undefined;
            console.log('Replication stopped');
        }
    }

    // Cierra la base de datos y detiene la replicación
    public async closeDatabase(): Promise<void> {
        try {
            await this.stopReplicator();
            if (this.database) {
                await this.database.close();
                this.database = undefined;
                console.log('Database closed successfully');
            }
        } catch (e) {
            console.error('Error closing database:', e);
        }
    }

    public getDatabase(): Database | undefined {
        return this.database;
    }
}

export const databaseService = new DatabaseService();