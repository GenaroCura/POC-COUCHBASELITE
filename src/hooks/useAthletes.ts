import { useEffect, useState } from 'react';
import { athleteListener } from '../../listenersChanges';
import { ItemAthlete } from '../../repository';

export function useAthletes(institutionId?: string) {
    const [athletes, setAthletes] = useState<ItemAthlete[]>([]);

    useEffect(() => {
        const unsubscribe = athleteListener.subscribe((data) => {
            if (institutionId) {
                setAthletes(data.filter(a => a.institution_id === institutionId));
            } else {
                setAthletes(data);
            }
        });
        return unsubscribe;
    }, [institutionId]);

    return athletes;
}

