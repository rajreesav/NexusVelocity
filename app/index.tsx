import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../src/hooks/useAuth';
import { Colors } from '../src/theme';

export default function Index() {
    // Just show a loader — _layout.tsx handles all routing
    const { isLoading } = useAuth();

    return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.primary }}>
            <ActivityIndicator size="large" color={Colors.accent} />
        </View>
    );
}
