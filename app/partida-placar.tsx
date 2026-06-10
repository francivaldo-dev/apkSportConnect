import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface SetScore {
  mandante: number;
  visitante: number;
  concluido: boolean;
  vencedor: 'mandante' | 'visitante' | null;
}

export default function PartidaPlacarScreen() {
  const router = useRouter();

  const [matchData, setMatchData] = useState<any>(null);

  // Volleyball states
  const [sets, setSets] = useState<SetScore[]>([
    { mandante: 0, visitante: 0, concluido: false, vencedor: null },
    { mandante: 0, visitante: 0, concluido: false, vencedor: null },
    { mandante: 0, visitante: 0, concluido: false, vencedor: null },
  ]);
  const [activeSetIndex, setActiveSetIndex] = useState(0);
  const [matchCompleted, setMatchCompleted] = useState(false);
  const [observacoes, setObservacoes] = useState('');

  // Futsal/Futebol/Basquete states
  const [futsalMandante, setFutsalMandante] = useState(0);
  const [futsalVisitante, setFutsalVisitante] = useState(0);
  const [tempoAcrescimo, setTempoAcrescimo] = useState('0');

  // Modal de input manual
  const [showInputModal, setShowInputModal] = useState(false);
  const [inputTarget, setInputTarget] = useState<{ team: 'mandante' | 'visitante'; setIdx?: number } | null>(null);
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    const loadMatchAndScores = async () => {
      try {
        const editMatch = await AsyncStorage.getItem('current_edit_match');
        const parsedMatch = editMatch ? JSON.parse(editMatch) : {
          id: '1',
          time_mandante: 'Falcons',
          time_visitante: 'Titans',
          modalidade: 'Futsal',
          local: 'Estádio Municipal',
          horario: 'Início: 19:30',
        };
        setMatchData(parsedMatch);

        const saved = await AsyncStorage.getItem(`active_match_scores_${parsedMatch.id}`);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.sets) setSets(parsed.sets);
          if (parsed.activeSetIndex !== undefined) setActiveSetIndex(parsed.activeSetIndex);
          if (parsed.matchCompleted !== undefined) setMatchCompleted(parsed.matchCompleted);
          if (parsed.observacoes !== undefined) setObservacoes(parsed.observacoes);
          if (parsed.placar_mandante !== undefined) setFutsalMandante(parsed.placar_mandante);
          if (parsed.placar_visitante !== undefined) setFutsalVisitante(parsed.placar_visitante);
          if (parsed.tempoAcrescimo !== undefined) setTempoAcrescimo(parsed.tempoAcrescimo);
        }
      } catch (err) {
        console.log('Erro ao ler placares:', err);
      }
    };
    loadMatchAndScores();
  }, []);

  const getSetsWon = () => {
    let mandante = 0; let visitante = 0;
    sets.forEach(s => {
      if (s.concluido) {
        if (s.vencedor === 'mandante') mandante++;
        else if (s.vencedor === 'visitante') visitante++;
      }
    });
    return { mandante, visitante };
  };

  const { mandante: setsWonFalcons, visitante: setsWonTitans } = getSetsWon();

  // ── Adicionar pontos no Vôlei ──
  const adjustPoints = (team: 'mandante' | 'visitante', amount: number) => {
    if (matchCompleted && amount > 0) {
      Alert.alert('Partida Concluída', 'Reduza a pontuação de um set para reabri-lo.');
      return;
    }
    setSets(prevSets => {
      const newSets = prevSets.map((s, idx) => {
        if (idx !== activeSetIndex) return s;
        const currentSet = { ...s };
        if (team === 'mandante') currentSet.mandante = Math.max(0, currentSet.mandante + amount);
        else currentSet.visitante = Math.max(0, currentSet.visitante + amount);

        const m = currentSet.mandante; const v = currentSet.visitante;
        if (m >= 11 && m - v >= 2) { currentSet.concluido = true; currentSet.vencedor = 'mandante'; }
        else if (v >= 11 && v - m >= 2) { currentSet.concluido = true; currentSet.vencedor = 'visitante'; }
        else { currentSet.concluido = false; currentSet.vencedor = null; }
        return currentSet;
      });

      let wonM = 0; let wonV = 0;
      newSets.forEach(s => {
        if (s.concluido) { if (s.vencedor === 'mandante') wonM++; if (s.vencedor === 'visitante') wonV++; }
      });
      const isCompleted = wonM >= 2 || wonV >= 2;
      setMatchCompleted(isCompleted);

      const currentSetJustCompleted = newSets[activeSetIndex].concluido;
      const previousSetWasCompleted = prevSets[activeSetIndex].concluido;
      if (currentSetJustCompleted && !previousSetWasCompleted && !isCompleted && activeSetIndex < 2) {
        setTimeout(() => setActiveSetIndex(prev => prev + 1), 800);
      }
      return newSets;
    });
  };

  // Setar pontuação manual no Vôlei
  const setPointsDirect = (team: 'mandante' | 'visitante', value: number, setIdx: number) => {
    setSets(prevSets => {
      const newSets = prevSets.map((s, idx) => {
        if (idx !== setIdx) return s;
        const currentSet = { ...s };
        if (team === 'mandante') currentSet.mandante = Math.max(0, value);
        else currentSet.visitante = Math.max(0, value);
        const m = currentSet.mandante; const v = currentSet.visitante;
        if (m >= 11 && m - v >= 2) { currentSet.concluido = true; currentSet.vencedor = 'mandante'; }
        else if (v >= 11 && v - m >= 2) { currentSet.concluido = true; currentSet.vencedor = 'visitante'; }
        else { currentSet.concluido = false; currentSet.vencedor = null; }
        return currentSet;
      });
      let wonM = 0; let wonV = 0;
      newSets.forEach(s => { if (s.concluido) { if (s.vencedor === 'mandante') wonM++; if (s.vencedor === 'visitante') wonV++; } });
      setMatchCompleted(wonM >= 2 || wonV >= 2);
      return newSets;
    });
  };

  // ── Adicionar pontos no Futsal/Futebol/Basquete ──
  const adjustFutsalPoints = (team: 'mandante' | 'visitante', amount: number) => {
    if (team === 'mandante') setFutsalMandante(prev => Math.max(0, prev + amount));
    else setFutsalVisitante(prev => Math.max(0, prev + amount));
  };

  const setFutsalDirect = (team: 'mandante' | 'visitante', value: number) => {
    if (team === 'mandante') setFutsalMandante(Math.max(0, value));
    else setFutsalVisitante(Math.max(0, value));
  };

  // ── Abrir modal de input manual ──
  const openInputModal = (team: 'mandante' | 'visitante', setIdx?: number) => {
    setInputTarget({ team, setIdx });
    setInputValue('');
    setShowInputModal(true);
  };

  const confirmManualInput = () => {
    const val = parseInt(inputValue, 10);
    if (isNaN(val) || val < 0) {
      Alert.alert('Valor inválido', 'Digite um número maior ou igual a 0.');
      return;
    }
    if (!inputTarget) return;
    const isVôlei = matchData?.modalidade === 'Vôlei';
    if (isVôlei && inputTarget.setIdx !== undefined) {
      setPointsDirect(inputTarget.team, val, inputTarget.setIdx);
    } else {
      setFutsalDirect(inputTarget.team, val);
    }
    setShowInputModal(false);
  };

  const handleSave = async () => {
    try {
      const isVolleyball = matchData?.modalidade === 'Vôlei';
      const dataToSave = {
        id: matchData?.id || '1',
        time_mandante: matchData?.time_mandante || 'Time A',
        time_visitante: matchData?.time_visitante || 'Time B',
        modalidade: matchData?.modalidade || 'Futsal',
        local: matchData?.local || '',
        placar_mandante: isVolleyball ? setsWonFalcons : futsalMandante,
        placar_visitante: isVolleyball ? setsWonTitans : futsalVisitante,
        status: 'concluido',
        sets: isVolleyball ? sets : null,
        activeSetIndex,
        matchCompleted,
        observacoes,
        tempoAcrescimo,
      };
      await AsyncStorage.setItem(`active_match_scores_${matchData?.id || '1'}`, JSON.stringify(dataToSave));
      await AsyncStorage.setItem('active_match_scores', JSON.stringify(dataToSave));
      Alert.alert(
        '✅ Resultado Salvo',
        'Súmula da partida salva. Redirecionando para Ao Vivo...',
        [{
          text: 'OK',
          onPress: () => router.replace('/(tabs)/aovivo' as any),
        }]
      );
    } catch (err) {
      Alert.alert('Erro', 'Ocorreu um erro ao salvar as alterações do placar.');
    }
  };

  const handleDiscard = () => {
    Alert.alert('Descartar Alterações', 'Tem certeza que deseja sair sem salvar?', [
      { text: 'Não', style: 'cancel' },
      { text: 'Sim', style: 'destructive', onPress: () => router.back() },
    ]);
  };

  const isVolleyball = matchData?.modalidade === 'Vôlei';
  const isBasquete = matchData?.modalidade === 'Basquete';
  const pontoLabel = isBasquete ? 'PONTOS' : 'GOLS';

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleDiscard} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isVolleyball ? 'Súmula Digital' : 'Gerenciar Placar'}
        </Text>
        <View style={{ width: 32 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

          {/* Campeonato Label */}
          <Text style={styles.subHeaderTitle}>
            {isVolleyball ? 'COPA UNIVERSITÁRIA • MELHOR DE 3 SETS' : 'CAMPEONATO REGIONAL • FINAL'}
          </Text>

          {/* Card da Partida */}
          <View style={styles.matchCard}>
            <View style={styles.matchMetaRow}>
              <View style={[styles.liveBadge, matchCompleted && styles.completedBadge]}>
                <Text style={[styles.liveBadgeText, matchCompleted && styles.completedBadgeText]}>
                  {matchCompleted ? '• CONCLUÍDO' : '• EM ANDAMENTO'}
                </Text>
              </View>
              <Text style={styles.stadiumText}>{matchData?.local || 'Arena'}</Text>
              <Text style={styles.startTimeText}>
                {isVolleyball ? `Sets: ${setsWonFalcons} - ${setsWonTitans}` : `Início: ${matchData?.horario || '19:30'}`}
              </Text>
            </View>

            <View style={styles.teamsVisualRow}>
              <View style={styles.teamContainer}>
                <View style={[styles.shieldBg, isVolleyball && setsWonFalcons >= 2 && styles.shieldWinner]}>
                  <Ionicons name="shield-half" size={40} color={isVolleyball && setsWonFalcons >= 2 ? '#10B981' : '#0066FF'} />
                </View>
                <Text style={styles.teamNameText}>{matchData?.time_mandante || 'Time A'}</Text>
                {isVolleyball && <Text style={styles.setsWonLabel}>{setsWonFalcons} {setsWonFalcons === 1 ? 'Set' : 'Sets'}</Text>}
              </View>
              <Text style={styles.vsSeparator}>vs</Text>
              <View style={styles.teamContainer}>
                <View style={[styles.shieldBg, isVolleyball && setsWonTitans >= 2 && styles.shieldWinner]}>
                  <Ionicons name="shield" size={40} color={isVolleyball && setsWonTitans >= 2 ? '#10B981' : '#E0F2FE'} />
                </View>
                <Text style={styles.teamNameText}>{matchData?.time_visitante || 'Time B'}</Text>
                {isVolleyball && <Text style={styles.setsWonLabel}>{setsWonTitans} {setsWonTitans === 1 ? 'Set' : 'Sets'}</Text>}
              </View>
            </View>
          </View>

          {/* ─── VÔLEI ─── */}
          {isVolleyball ? (
            <>
              {matchCompleted && (
                <View style={styles.winnerBanner}>
                  <Ionicons name="trophy" size={24} color="#F59E0B" style={{ marginRight: 8 }} />
                  <Text style={styles.winnerBannerText}>
                    Vitória de{' '}
                    <Text style={{ fontWeight: 'bold' }}>
                      {setsWonFalcons >= 2 ? (matchData?.time_mandante || 'Time A') : (matchData?.time_visitante || 'Time B')}
                    </Text>
                    {' '}por {setsWonFalcons} a {setsWonTitans} sets!
                  </Text>
                </View>
              )}

              {/* Seletor de Sets */}
              <View style={styles.setsTabsRow}>
                {sets.map((set, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.setTabButton,
                      index === activeSetIndex && styles.setTabButtonActive,
                      set.concluido && styles.setTabButtonCompleted,
                    ]}
                    onPress={() => setActiveSetIndex(index)}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.setTabText,
                      index === activeSetIndex && styles.setTabTextActive,
                      set.concluido && styles.setTabTextCompleted,
                    ]}>Set {index + 1}</Text>
                    <Text style={styles.setTabSubText}>
                      {set.concluido ? `${set.mandante} x ${set.visitante}` : (index === activeSetIndex ? 'Jogando' : 'Aguardando')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Placar do Set Ativo */}
              <View style={styles.scoreBoardCard}>
                <View style={styles.scoreBoardHeader}>
                  <Text style={styles.scoreBoardTitle}>PONTOS NO SET {activeSetIndex + 1}</Text>
                  {sets[activeSetIndex].concluido && (
                    <View style={styles.setCompletedBadge}>
                      <Text style={styles.setCompletedBadgeText}>SET CONCLUÍDO</Text>
                    </View>
                  )}
                </View>

                <View style={styles.pointControllersRow}>
                  {/* Mandante */}
                  <View style={styles.pointController}>
                    <Text style={styles.teamShortName}>{(matchData?.time_mandante || 'Time A').toUpperCase()}</Text>
                    <Text style={styles.pointsDisplay}>{sets[activeSetIndex].mandante}</Text>
                    {/* Botões rápidos */}
                    <View style={styles.quickButtonsRow}>
                      <TouchableOpacity style={styles.quickBtnMinus} onPress={() => adjustPoints('mandante', -1)} activeOpacity={0.7}>
                        <Ionicons name="remove" size={16} color="#71717A" />
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.quickBtnPlus} onPress={() => adjustPoints('mandante', 1)} activeOpacity={0.8}>
                        <Text style={styles.quickBtnText}>+1</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.quickBtnPlus} onPress={() => adjustPoints('mandante', 5)} activeOpacity={0.8}>
                        <Text style={styles.quickBtnText}>+5</Text>
                      </TouchableOpacity>
                    </View>
                    {/* Input manual */}
                    <TouchableOpacity style={styles.manualInputBtn} onPress={() => openInputModal('mandante', activeSetIndex)} activeOpacity={0.7}>
                      <Ionicons name="pencil" size={13} color="#0066FF" style={{ marginRight: 4 }} />
                      <Text style={styles.manualInputBtnText}>Digitar</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.scoreBoardDivider} />

                  {/* Visitante */}
                  <View style={styles.pointController}>
                    <Text style={styles.teamShortName}>{(matchData?.time_visitante || 'Time B').toUpperCase()}</Text>
                    <Text style={styles.pointsDisplay}>{sets[activeSetIndex].visitante}</Text>
                    <View style={styles.quickButtonsRow}>
                      <TouchableOpacity style={styles.quickBtnMinus} onPress={() => adjustPoints('visitante', -1)} activeOpacity={0.7}>
                        <Ionicons name="remove" size={16} color="#71717A" />
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.quickBtnPlus} onPress={() => adjustPoints('visitante', 1)} activeOpacity={0.8}>
                        <Text style={styles.quickBtnText}>+1</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.quickBtnPlus} onPress={() => adjustPoints('visitante', 5)} activeOpacity={0.8}>
                        <Text style={styles.quickBtnText}>+5</Text>
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity style={styles.manualInputBtn} onPress={() => openInputModal('visitante', activeSetIndex)} activeOpacity={0.7}>
                      <Ionicons name="pencil" size={13} color="#0066FF" style={{ marginRight: 4 }} />
                      <Text style={styles.manualInputBtnText}>Digitar</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* Resumo de todos os Sets */}
              <View style={styles.allSetsCard}>
                <View style={styles.allSetsHeader}>
                  <View style={styles.blueIndicator} />
                  <Text style={styles.allSetsTitle}>TODOS OS SETS</Text>
                </View>
                {sets.map((set, idx) => (
                  <TouchableOpacity key={idx} style={[styles.setRow, idx === activeSetIndex && styles.setRowActive]} onPress={() => setActiveSetIndex(idx)} activeOpacity={0.7}>
                    <Text style={styles.setRowLabel}>Set {idx + 1}</Text>
                    <View style={styles.setRowScores}>
                      <Text style={styles.setRowScore}>{set.mandante}</Text>
                      <Text style={styles.setRowDash}>—</Text>
                      <Text style={styles.setRowScore}>{set.visitante}</Text>
                    </View>
                    {set.concluido
                      ? <View style={styles.setRowBadgeDone}><Text style={styles.setRowBadgeText}>✓</Text></View>
                      : idx === activeSetIndex
                        ? <View style={styles.setRowBadgeActive}><Text style={styles.setRowBadgeText}>Atual</Text></View>
                        : <View style={styles.setRowBadgeWait}><Text style={[styles.setRowBadgeText, { color: '#52525B' }]}>Aguarda</Text></View>
                    }
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : (
            /* ─── FUTSAL / FUTEBOL / BASQUETE ─── */
            <View style={styles.scoreBoardCard}>
              <View style={styles.scoreBoardHeader}>
                <Text style={styles.scoreBoardTitle}>
                  {isBasquete ? 'PONTOS DA PARTIDA' : 'GOLS DA PARTIDA'}
                </Text>
                <Text style={styles.scoreBoardSubtitle}>{matchData?.modalidade}</Text>
              </View>

              <View style={styles.pointControllersRow}>
                {/* Mandante */}
                <View style={styles.pointController}>
                  <Text style={styles.teamShortName}>{(matchData?.time_mandante || 'Time A').toUpperCase()}</Text>
                  <Text style={styles.pointsDisplay}>{futsalMandante}</Text>
                  <View style={styles.quickButtonsRow}>
                    <TouchableOpacity style={styles.quickBtnMinus} onPress={() => adjustFutsalPoints('mandante', -1)} activeOpacity={0.7}>
                      <Ionicons name="remove" size={16} color="#71717A" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.quickBtnPlus} onPress={() => adjustFutsalPoints('mandante', 1)} activeOpacity={0.8}>
                      <Text style={styles.quickBtnText}>+1</Text>
                    </TouchableOpacity>
                    {isBasquete && (
                      <>
                        <TouchableOpacity style={styles.quickBtnPlus} onPress={() => adjustFutsalPoints('mandante', 2)} activeOpacity={0.8}>
                          <Text style={styles.quickBtnText}>+2</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.quickBtnPlus} onPress={() => adjustFutsalPoints('mandante', 3)} activeOpacity={0.8}>
                          <Text style={styles.quickBtnText}>+3</Text>
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                  <TouchableOpacity style={styles.manualInputBtn} onPress={() => openInputModal('mandante')} activeOpacity={0.7}>
                    <Ionicons name="pencil" size={13} color="#0066FF" style={{ marginRight: 4 }} />
                    <Text style={styles.manualInputBtnText}>Digitar {pontoLabel}</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.scoreBoardDivider} />

                {/* Visitante */}
                <View style={styles.pointController}>
                  <Text style={styles.teamShortName}>{(matchData?.time_visitante || 'Time B').toUpperCase()}</Text>
                  <Text style={styles.pointsDisplay}>{futsalVisitante}</Text>
                  <View style={styles.quickButtonsRow}>
                    <TouchableOpacity style={styles.quickBtnMinus} onPress={() => adjustFutsalPoints('visitante', -1)} activeOpacity={0.7}>
                      <Ionicons name="remove" size={16} color="#71717A" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.quickBtnPlus} onPress={() => adjustFutsalPoints('visitante', 1)} activeOpacity={0.8}>
                      <Text style={styles.quickBtnText}>+1</Text>
                    </TouchableOpacity>
                    {isBasquete && (
                      <>
                        <TouchableOpacity style={styles.quickBtnPlus} onPress={() => adjustFutsalPoints('visitante', 2)} activeOpacity={0.8}>
                          <Text style={styles.quickBtnText}>+2</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.quickBtnPlus} onPress={() => adjustFutsalPoints('visitante', 3)} activeOpacity={0.8}>
                          <Text style={styles.quickBtnText}>+3</Text>
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                  <TouchableOpacity style={styles.manualInputBtn} onPress={() => openInputModal('visitante')} activeOpacity={0.7}>
                    <Ionicons name="pencil" size={13} color="#0066FF" style={{ marginRight: 4 }} />
                    <Text style={styles.manualInputBtnText}>Digitar {pontoLabel}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          {/* Detalhes */}
          <View style={styles.detailsSection}>
            <View style={styles.detailsSectionHeader}>
              <View style={styles.blueIndicator} />
              <Text style={styles.detailsSectionTitle}>Detalhes da Partida</Text>
            </View>
            {!isVolleyball && (
              <>
                <Text style={styles.inputLabel}>Tempo de Acréscimo (min)</Text>
                <TextInput
                  style={[styles.textInput, { marginBottom: 16 }]}
                  keyboardType="numeric"
                  value={tempoAcrescimo}
                  onChangeText={setTempoAcrescimo}
                  placeholderTextColor="#52525B"
                />
              </>
            )}
            <Text style={styles.inputLabel}>Observações Técnicas</Text>
            <TextInput
              style={[styles.textInput, styles.textAreaInput]}
              multiline
              numberOfLines={4}
              value={observacoes}
              onChangeText={setObservacoes}
              placeholder="Ex: Substituição aos 40', cartão amarelo..."
              placeholderTextColor="#52525B"
            />
          </View>

          {/* Botões de Ação */}
          <TouchableOpacity style={styles.saveButton} onPress={handleSave} activeOpacity={0.8}>
            <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
            <Text style={styles.saveButtonText}>Salvar Resultado</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.discardButton} onPress={handleDiscard} activeOpacity={0.7}>
            <Text style={styles.discardButtonText}>Descartar Alterações</Text>
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modal Input Manual */}
      <Modal visible={showInputModal} transparent animationType="fade" onRequestClose={() => setShowInputModal(false)}>
        <View style={styles.inputModalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <View style={styles.inputModalBox}>
              <Text style={styles.inputModalTitle}>
                {inputTarget?.team === 'mandante' ? (matchData?.time_mandante || 'Time A') : (matchData?.time_visitante || 'Time B')}
              </Text>
              <Text style={styles.inputModalSubtitle}>
                {isVolleyball && inputTarget?.setIdx !== undefined
                  ? `Pontos no Set ${(inputTarget.setIdx ?? 0) + 1}`
                  : `${pontoLabel} na Partida`
                }
              </Text>
              <TextInput
                style={styles.inputModalField}
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor="#52525B"
                value={inputValue}
                onChangeText={setInputValue}
                autoFocus
                maxLength={3}
              />
              <View style={styles.inputModalActions}>
                <TouchableOpacity style={styles.inputModalCancel} onPress={() => setShowInputModal(false)} activeOpacity={0.7}>
                  <Text style={styles.inputModalCancelText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.inputModalConfirm} onPress={confirmManualInput} activeOpacity={0.8}>
                  <Text style={styles.inputModalConfirmText}>Confirmar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0C0C0E' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: '#1C1C1E', backgroundColor: '#0C0C0E',
  },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#0066FF' },
  scrollContent: { padding: 16, paddingBottom: 40 },
  subHeaderTitle: { fontSize: 11, fontWeight: 'bold', color: '#A1A1AA', letterSpacing: 1, marginBottom: 16, textAlign: 'center' },

  matchCard: { backgroundColor: '#18181B', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#27272A' },
  matchMetaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  liveBadge: { backgroundColor: '#0066FF15', borderColor: '#0066FF', borderWidth: 0.5, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3 },
  liveBadgeText: { color: '#0066FF', fontSize: 9, fontWeight: 'bold' },
  completedBadge: { backgroundColor: '#10B98115', borderColor: '#10B981' },
  completedBadgeText: { color: '#10B981' },
  stadiumText: { color: '#A1A1AA', fontSize: 11 },
  startTimeText: { color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' },
  teamsVisualRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingVertical: 6 },
  teamContainer: { alignItems: 'center' },
  shieldBg: { width: 68, height: 68, borderRadius: 34, backgroundColor: '#27272A', justifyContent: 'center', alignItems: 'center', marginBottom: 8, borderWidth: 1, borderColor: '#3F3F46' },
  shieldWinner: { borderColor: '#10B981', backgroundColor: '#10B98110' },
  teamNameText: { color: '#FFFFFF', fontSize: 14, fontWeight: 'bold' },
  setsWonLabel: { color: '#A1A1AA', fontSize: 12, marginTop: 2 },
  vsSeparator: { color: '#71717A', fontSize: 15, fontWeight: 'bold' },

  winnerBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F59E0B15', borderColor: '#F59E0B50', borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 16 },
  winnerBannerText: { color: '#F59E0B', fontSize: 13, flex: 1 },

  setsTabsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16, gap: 8 },
  setTabButton: { flex: 1, backgroundColor: '#18181B', borderRadius: 10, paddingVertical: 10, alignItems: 'center', borderWidth: 1.5, borderColor: '#27272A' },
  setTabButtonActive: { borderColor: '#0066FF', backgroundColor: '#0066FF08' },
  setTabButtonCompleted: { borderColor: '#10B98130', backgroundColor: '#10B98105' },
  setTabText: { color: '#71717A', fontSize: 12, fontWeight: '600' },
  setTabTextActive: { color: '#0066FF' },
  setTabTextCompleted: { color: '#10B981' },
  setTabSubText: { color: '#A1A1AA', fontSize: 10, marginTop: 4 },

  scoreBoardCard: { backgroundColor: '#18181B', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#27272A' },
  scoreBoardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottomWidth: 1, borderBottomColor: '#27272A', paddingBottom: 10 },
  scoreBoardTitle: { fontSize: 12, fontWeight: 'bold', color: '#A1A1AA', letterSpacing: 0.5 },
  scoreBoardSubtitle: { fontSize: 11, color: '#52525B', fontWeight: '500' },
  setCompletedBadge: { backgroundColor: '#10B98115', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  setCompletedBadgeText: { color: '#10B981', fontSize: 9, fontWeight: 'bold' },
  pointControllersRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  pointController: { flex: 1, alignItems: 'center' },
  teamShortName: { color: '#A1A1AA', fontSize: 11, fontWeight: '600', marginBottom: 8, textAlign: 'center' },
  pointsDisplay: { fontSize: 54, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 12 },
  scoreBoardDivider: { width: 1, height: 120, backgroundColor: '#27272A', marginTop: 40 },

  quickButtonsRow: { flexDirection: 'row', gap: 6, marginBottom: 10, flexWrap: 'wrap', justifyContent: 'center' },
  quickBtnMinus: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: '#27272A', justifyContent: 'center', alignItems: 'center' },
  quickBtnPlus: { minWidth: 40, height: 36, borderRadius: 18, backgroundColor: '#0066FF', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10 },
  quickBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: 'bold' },
  manualInputBtn: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#0066FF30', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: '#0066FF08' },
  manualInputBtnText: { color: '#0066FF', fontSize: 12, fontWeight: '600' },

  // Todos os Sets (Vôlei)
  allSetsCard: { backgroundColor: '#18181B', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#27272A' },
  allSetsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  allSetsTitle: { fontSize: 12, fontWeight: 'bold', color: '#A1A1AA', letterSpacing: 0.5 },
  setRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#27272A' },
  setRowActive: { backgroundColor: '#0066FF06', borderRadius: 8 },
  setRowLabel: { color: '#FFFFFF', fontSize: 13, fontWeight: '600', width: 48 },
  setRowScores: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  setRowScore: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', width: 32, textAlign: 'center' },
  setRowDash: { color: '#52525B', fontSize: 14 },
  setRowBadgeDone: { backgroundColor: '#10B98115', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  setRowBadgeActive: { backgroundColor: '#0066FF15', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  setRowBadgeWait: { backgroundColor: '#27272A', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  setRowBadgeText: { color: '#10B981', fontSize: 10, fontWeight: 'bold' },

  detailsSection: { backgroundColor: '#18181B', borderRadius: 16, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: '#27272A' },
  detailsSectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  detailsSectionTitle: { fontSize: 15, fontWeight: 'bold', color: '#FFFFFF' },
  blueIndicator: { width: 3, height: 16, backgroundColor: '#0066FF', marginRight: 8, borderRadius: 1.5 },
  inputLabel: { fontSize: 12, fontWeight: '500', color: '#A1A1AA', marginBottom: 8, marginTop: 4 },
  textInput: { backgroundColor: '#0C0C0E', borderWidth: 1.5, borderColor: '#27272A', borderRadius: 8, height: 48, paddingHorizontal: 12, color: '#FFFFFF', fontSize: 14 },
  textAreaInput: { height: 80, paddingTop: 12, textAlignVertical: 'top' },

  saveButton: { flexDirection: 'row', backgroundColor: '#0066FF', height: 52, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 12, shadowColor: '#0066FF', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 4 },
  saveButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  discardButton: { borderWidth: 1.5, borderColor: '#27272A', height: 52, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  discardButtonText: { color: '#EF4444', fontSize: 15, fontWeight: 'bold' },

  // Modal Input Manual
  inputModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  inputModalBox: { backgroundColor: '#18181B', borderRadius: 20, padding: 24, width: '100%', borderWidth: 1, borderColor: '#27272A' },
  inputModalTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'center', marginBottom: 4 },
  inputModalSubtitle: { fontSize: 12, color: '#A1A1AA', textAlign: 'center', marginBottom: 20 },
  inputModalField: { backgroundColor: '#0C0C0E', borderWidth: 2, borderColor: '#0066FF', borderRadius: 12, height: 64, fontSize: 32, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'center', marginBottom: 20 },
  inputModalActions: { flexDirection: 'row', gap: 12 },
  inputModalCancel: { flex: 1, height: 48, borderRadius: 10, borderWidth: 1, borderColor: '#27272A', justifyContent: 'center', alignItems: 'center' },
  inputModalCancelText: { color: '#71717A', fontSize: 14, fontWeight: '600' },
  inputModalConfirm: { flex: 1, height: 48, borderRadius: 10, backgroundColor: '#0066FF', justifyContent: 'center', alignItems: 'center' },
  inputModalConfirmText: { color: '#FFFFFF', fontSize: 14, fontWeight: 'bold' },
});
