import { ListenerToken } from 'cbl-reactnative';
import { databaseService } from './configDB';
import { ItemAthlete } from './repository';

// SISTEMA DE SUSCRIPCIÓN CENTRALIZADO
// El query se mantiene siempre activo una vez iniciado para garantizar sync en tiempo real

class AthleteListenerManager {
    private queryToken: ListenerToken | undefined;
    private subscribers: Set<(athletes: ItemAthlete[]) => void> = new Set();
    private currentAthletes: ItemAthlete[] = []; // Caché de últimos datos
    private isStarted: boolean = false;

    /**
     * Inicia el live query. Se llama una vez y nunca se detiene.
     * Debe llamarse después de inicializar la base de datos.
     */
    public async start(): Promise<void> {
        if (this.isStarted) return;
        this.isStarted = true;
        await this.startLiveQuery();
    }

    /**
     * Suscribe un callback para recibir actualizaciones de atletas.
     * Retorna una función para desuscribirse.
     */
    public subscribe(callback: (athletes: ItemAthlete[]) => void): () => void {
        this.subscribers.add(callback);

        // Notificar inmediatamente si ya tenemos datos
        if (this.currentAthletes.length > 0) {
            callback(this.currentAthletes);
        }

        // Asegurar que el query esté corriendo
        if (!this.isStarted) {
            this.start();
        }

        return () => {
            this.subscribers.delete(callback);
            // NO detenemos el query - siempre sigue activo
        };
    }

    /**
     * Obtiene los atletas actuales sin suscribirse a cambios.
     */
    public getCurrentAthletes(): ItemAthlete[] {
        return this.currentAthletes;
    }

    private async startLiveQuery(): Promise<void> {
        const db = databaseService.getDatabase();
        if (!db || this.queryToken) return;

        const queryStr = `
            SELECT META().id AS id, * 
            FROM \`infoathletes\`.\`athletes\` 
            WHERE type = 'athlete'
        `;

        try {
            const query = db.createQuery(queryStr);
            this.queryToken = await query.addChangeListener((change: any) => {
                try {
                    // console.log('⚡ Query Change Event Fired:', JSON.stringify(change));
                    if (change.results) {
                        // Safe conversion to array in case it's a ResultSet iterable
                        let resultsArray: any[] = [];

                        // Check if it's already an array or needs iteration
                        if (Array.isArray(change.results)) {
                            resultsArray = change.results;
                        } else if (typeof change.results[Symbol.iterator] === 'function') {
                            resultsArray = Array.from(change.results);
                        } else {
                            // Fallback or assume it's an object with array-like access
                            console.warn('Unknown ResultSet format, attempting direct map access');
                            resultsArray = change.results;
                        }

                        const data = resultsArray.map((row: any) => {
                            const doc = row.athletes;
                            const t = doc?.type; // Debug check
                            return {
                                id: row.id,
                                type: doc?.type,
                                name: doc?.name,
                                email: doc?.email,
                                document_id: doc?.document_id,
                                institution_id: doc?.institution_id ? String(doc.institution_id) : '',
                                created_at: doc?.created_at,
                                updated_at: doc?.updated_at,
                                deleted_at: doc?.deleted_at
                            };
                        });

                        console.log(`⚡ Listener processed ${data.length} athletes. First: ${data[0]?.name}`);
                        this.currentAthletes = data;
                        this.subscribers.forEach(cb => cb(data));
                    }
                } catch (err) {
                    console.error('❌ Error processing query change:', err);
                }
            });
            console.log('✅ Athlete live query started (always active)');
        } catch (e) {
            console.error('Error starting athlete live query:', e);
            this.isStarted = false;
        }
    }

    public async stop(): Promise<void> {
        if (this.queryToken && !this.queryToken.isRemoved()) {
            try {
                await this.queryToken.remove();
                console.log('Athlete live query stopped');
            } catch (e) {
                console.warn('Error stopping athlete live query:', e);
            }
        }
        this.queryToken = undefined;
        this.isStarted = false;
        this.currentAthletes = [];
    }
}

export const athleteListener = new AthleteListenerManager();

