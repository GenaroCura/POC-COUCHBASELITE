import { MutableDocument, ResultSet } from 'cbl-reactnative';
import { databaseService } from './configDB';

export interface ItemAthlete {
    id?: string;
    type: string;
    name: string;
    email: string;
    document_id: string;
    institution_id: string;
    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;
}

export class Repository {
    private get db() {
        const _db = databaseService.getDatabase();
        if (!_db) throw new Error("Database not initialized. Call initializeDatabase() first.");
        return _db;
    }

    async createAthlete(data: ItemAthlete): Promise<string> {
        const collection = await this.db.collection('athletes', 'infoathletes');
        if (!collection) throw new Error("Collection not found");

        const doc = new MutableDocument(data.email);
        doc.setString('type', 'athlete');
        doc.setString('name', data.name);
        doc.setString('email', data.email);
        doc.setString('document_id', data.document_id);
        doc.setString('institution_id', String(data.institution_id));
        const now = new Date().toISOString();
        doc.setString('created_at', data.created_at || now);
        doc.setString('updated_at', data.updated_at || now);

        await collection.save(doc);
        console.debug(`Atleta creado con ID (Email): ${doc.getId()}`);

        return doc.getId();
    }

    async getById(id: string): Promise<ItemAthlete | null> {
        const collection = await this.db.collection('athletes', 'infoathletes');
        if (!collection) throw new Error("Collection not found");

        const doc = await collection.document(id);

        if (!doc) {
            console.debug(`No se encontró documento con ID: ${id}`);
            return null;
        }

        return {
            id: doc.getId(),
            type: doc.getString('type') || '',
            name: doc.getString('name') || '',
            email: doc.getString('email') || '',
            document_id: doc.getString('document_id') || '',
            institution_id: doc.getString('institution_id') || String(doc.getValue('institution_id') || ''),
            created_at: doc.getString('created_at') || null,
            updated_at: doc.getString('updated_at') || null,
            deleted_at: doc.getString('deleted_at') || null
        };
    }

    async getAllAthletes(): Promise<ItemAthlete[]> {
        const queryStr = `
            SELECT META().id AS id, * 
            FROM \`infoathletes\`.\`athletes\` 
            WHERE type = 'athlete'
        `;

        const query = this.db.createQuery(queryStr);
        const resultSet: ResultSet = await query.execute();
        const results = await resultSet;

        return results.map(row => {
            const data = row.athletes
            return {
                id: row.id,
                type: data.type,
                name: data.name,
                email: data.email,
                document_id: data.document_id,
                institution_id: data.institution_id ? String(data.institution_id) : '',
                created_at: data.created_at,
                updated_at: data.updated_at,
                deleted_at: data.deleted_at
            };
        });
    }

    async updateAthlete(id: string, updates: Partial<ItemAthlete>): Promise<void> {
        const collection = await this.db.collection('athletes', 'infoathletes');
        const doc = await collection?.document(id);

        if (!doc) throw new Error(`Atleta no encontrado: ${id}`);

        const mutableDoc = MutableDocument.fromDocument(doc);

        if (updates.name) mutableDoc.setString('name', updates.name);
        if (updates.email) mutableDoc.setString('email', updates.email);
        if (updates.document_id) mutableDoc.setString('document_id', updates.document_id);
        if (updates.institution_id) mutableDoc.setString('institution_id', String(updates.institution_id));

        mutableDoc.setString('updated_at', new Date().toISOString());

        if (updates.deleted_at) mutableDoc.setString('deleted_at', updates.deleted_at);

        await collection?.save(mutableDoc);
        console.log(`🔄 Atleta actualizado: ${id}`);
    }

    async delete(id: string): Promise<void> {
        const collection = await this.db.collection('athletes', 'infoathletes');
        const doc = await collection?.document(id);

        if (doc) {
            await collection.deleteDocument(doc);
            console.log(`🗑️ Atleta eliminado: ${id}`);
        }
    }
}

export const repository = new Repository();
