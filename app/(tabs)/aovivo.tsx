import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from 'expo-router';

interface LiveMatch {
  id: string;
  modalidade: string;
  time_mandante: string;
  time_visitante: string;
  placar_mandante: number;
  placar_visitante: number;
  periodo: string;
  tempo: string;
  local: string;
  status: string;
  icon: string;
  color: string;
  feed: string[];
  sets?: any[];
  activeSetIndex?: number;
}

export default function AoVivoScreen() {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [liveMatches, setLiveMatches] = useState<LiveMatch[]>([
    {
      id: '1',
      modalidade: 'Vôlei Masculino',
      time_mandante: 'Falcons',
      time_visitante: 'Titans',
      placar_mandante: 0,
      placar_visitante: 0,
      periodo: 'Set 1',
      tempo: '0-0',
      local: 'Quadra Central',
      status: 'andamento',
      icon: 'rose',
      color: '#0066FF',
      feed: [
        '0-0 - Partida prestes a iniciar.',
      ],
    },
    {
      id: '2',
      modalidade: 'Futsal Feminino',
      time_mandante: 'Lobos UFRJ',
      time_visitante: 'Tigres PUC',
      placar_mandante: 3,
      placar_visitante: 2,
      periodo: '2ºT',
      tempo: '14:20',
      local: 'Arena Central',
      status: 'andamento',
      icon: 'football',
      color: '#10B981',
      feed: [
        '14:20 - GOL DA UFRJ! Lobos amplia a vantagem com um chute forte no canto.',
        '12:10 - Cartão amarelo para a camisa 8 da PUC por falta dura.',
      ],
    },
    {
      id: '3',
      modalidade: 'Vôlei Masculino',
      time_mandante: 'Titãs Acadêmicos',
      time_visitante: 'Dragões Eng.',
      placar_mandante: 2, // Sets
      placar_visitante: 1, // Sets
      periodo: '4º Set',
      tempo: '18-15',
      local: 'Quadra 2',
      status: 'andamento',
      icon: 'rose', // fallback vôlei
      color: '#0066FF',
      feed: [
        '18-15 - Ponto de bloqueio espetacular dos Titãs!',
        '17-15 - Dragões pontua em ataque explorando o bloqueio.',
      ],
    },
  ]);

  useEffect(() => {
    const loadSavedScores = async () => {
      try {
        const saved = await AsyncStorage.getItem('active_match_scores');
        if (saved) {
          const { placar_mandante, placar_visitante, sets, status, activeSetIndex, observacoes } = JSON.parse(saved);
          setLiveMatches(prev => prev.map(m => m.id === '1' ? {
            ...m,
            placar_mandante: placar_mandante,
            placar_visitante: placar_visitante,
            status: status || m.status,
            periodo: status === 'concluido' ? 'Concluído' : `Set ${activeSetIndex + 1}`,
            tempo: status === 'concluido' ? 'Fim' : `${sets[activeSetIndex].mandante}-${sets[activeSetIndex].visitante}`,
            sets: sets,
            activeSetIndex: activeSetIndex,
            feed: [
              status === 'concluido' ? `Fim de Jogo! Placar final: ${placar_mandante} a ${placar_visitante} sets.` : `Pontuação atualizada do Set ${activeSetIndex + 1}: ${sets[activeSetIndex].mandante} - ${sets[activeSetIndex].visitante}`,
              observacoes ? `Obs: ${observacoes}` : 'Acompanhando ao vivo.',
            ]
          } : m));
        }
      } catch (err) {
        console.log('Erro ao ler placar:', err);
      } finally {
        setLoading(false);
      }
    };

    const unsubscribe = navigation.addListener('focus', () => {
      loadSavedScores();
    });
    
    loadSavedScores();
    return unsubscribe;
  }, [navigation]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0066FF" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <Image 
            source={require('../../assets/images/logo.png')} 
            style={{ width: 28, height: 28, marginRight: 8, borderRadius: 14 }} 
          />
          <Text style={styles.logoText}>Esportes Ao Vivo</Text>
        </View>
        <View style={styles.liveIndicatorPulse}>
          <View style={styles.pulseDot} />
          <Text style={styles.pulseText}>LIVE</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {liveMatches.map(match => (
          <View key={match.id} style={styles.matchCard}>
            
            {/* Top Meta */}
            <View style={styles.matchHeader}>
              <View style={styles.sportBadge}>
                <Ionicons name={match.icon as any} size={14} color={match.color} style={{ marginRight: 6 }} />
                <Text style={styles.sportText}>{match.modalidade}</Text>
              </View>
              
              <View style={styles.liveClockBadge}>
                <View style={styles.redDot} />
                <Text style={styles.liveClockText}>{match.periodo} • {match.tempo}</Text>
              </View>
            </View>

            {/* Placares */}
            <View style={styles.teamsRow}>
              <View style={styles.teamInfo}>
                <Text style={styles.teamName}>{match.time_mandante}</Text>
                <Text style={styles.teamRole}>MANDANTE</Text>
              </View>
              
              <View style={styles.scoreArea}>
                <View style={styles.scoreBox}>
                  <Text style={styles.scoreText}>{match.placar_mandante}</Text>
                  <Text style={styles.scoreDivider}>-</Text>
                  <Text style={styles.scoreText}>{match.placar_visitante}</Text>
                </View>
                {/* Sets Detail */}
                {match.sets && (
                  <Text style={styles.setsMiniText}>
                    Sets: {match.sets.map((s: any, idx: number) => s.concluido ? `${s.mandante}-${s.visitante}` : (idx === match.activeSetIndex && match.status !== 'concluido' ? `(${s.mandante}-${s.visitante})` : '')).filter(Boolean).join(', ')}
                  </Text>
                )}
              </View>

              <View style={[styles.teamInfo, { alignItems: 'flex-end' }]}>
                <Text style={styles.teamName}>{match.time_visitante}</Text>
                <Text style={styles.teamRole}>VISITANTE</Text>
              </View>
            </View>

            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={14} color="#71717A" style={{ marginRight: 4 }} />
              <Text style={styles.locationText}>{match.local}</Text>
            </View>

            {/* Transmissão de Texto Rápida */}
            <View style={styles.feedSection}>
              <Text style={styles.feedHeader}>LANCES RECENTES</Text>
              {match.feed.map((f: string, index: number) => (
                <View key={index} style={styles.feedItem}>
                  <View style={styles.feedIndicatorDot} />
                  <Text style={styles.feedItemText}>{f}</Text>
                </View>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0C0C0E',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0C0C0E',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1C1C1E',
    backgroundColor: '#0C0C0E',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0066FF',
  },
  liveIndicatorPulse: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EF444415',
    borderColor: '#EF4444',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
    marginRight: 6,
  },
  pulseText: {
    color: '#EF4444',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 80,
  },
  matchCard: {
    backgroundColor: '#18181B',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  matchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sportBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#27272A',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  sportText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  liveClockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EF444415',
    borderColor: '#EF4444',
    borderWidth: 0.5,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  redDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#EF4444',
    marginRight: 4,
  },
  liveClockText: {
    color: '#EF4444',
    fontSize: 10,
    fontWeight: 'bold',
  },
  teamsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    marginBottom: 12,
  },
  teamInfo: {
    flex: 2,
  },
  teamName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  teamRole: {
    fontSize: 9,
    color: '#71717A',
    fontWeight: '600',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  scoreBox: {
    flex: 3,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0C0C0E',
    borderRadius: 8,
    height: 48,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  scoreText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    width: 36,
    textAlign: 'center',
  },
  scoreDivider: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#71717A',
    marginHorizontal: 4,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#27272A',
    paddingBottom: 12,
  },
  locationText: {
    color: '#71717A',
    fontSize: 12,
  },
  feedSection: {
    backgroundColor: '#0C0C0E',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  feedHeader: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#71717A',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  feedItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 4,
  },
  feedIndicatorDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#0066FF',
    marginTop: 6,
    marginRight: 8,
  },
  feedItemText: {
    flex: 1,
    color: '#D1D5DB',
    fontSize: 12,
    lineHeight: 16,
  },
  scoreArea: {
    flex: 3,
    alignItems: 'center',
  },
  setsMiniText: {
    color: '#0066FF',
    fontSize: 11,
    fontWeight: 'bold',
    marginTop: 6,
  },
});
