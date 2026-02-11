import { useEffect, useState } from 'react';
import { athleteListener } from '../../listenersChanges';
import { ItemAthlete } from '../../repository';

/**
 * Hook para obtener un atleta individual en tiempo real.
 * Se actualiza automáticamente cuando cambia en la base de datos.
 */
export function useAthlete(athleteId: string | undefined) {
    const [athlete, setAthlete] = useState<ItemAthlete | null>(null);

    useEffect(() => {
        if (!athleteId) {
            setAthlete(null);
            return;
        }

        const unsubscribe = athleteListener.subscribe((allAthletes) => {
            const found = allAthletes.find(a => a.id === athleteId);
            setAthlete(found || null);
        });

        return unsubscribe;
    }, [athleteId]);

    return athlete;
}
