import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Dimensions,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const {width: SCREEN_WIDTH, height: SCREEN_HEIGHT} = Dimensions.get('window');

const BIRD_SIZE = 34;
const PIPE_WIDTH = 60;
const PIPE_GAP = 170;
const GROUND_HEIGHT = 90;
const GRAVITY = 0.6;
const JUMP_VELOCITY = -8.5;
const PIPE_SPEED = 2.8;
const SCORE_STORAGE_KEY = 'flappybird:last_scores';

function randomGapTop() {
  const minTop = 80;
  const maxTop = SCREEN_HEIGHT - GROUND_HEIGHT - PIPE_GAP - 120;
  return Math.floor(Math.random() * (maxTop - minTop + 1)) + minTop;
}

export default function App() {
  const [birdY, setBirdY] = useState(SCREEN_HEIGHT * 0.45);
  const [velocity, setVelocity] = useState(0);
  const [pipeX, setPipeX] = useState(SCREEN_WIDTH + 40);
  const [gapTop, setGapTop] = useState(randomGapTop());
  const [score, setScore] = useState(0);
  const [started, setStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [showScores, setShowScores] = useState(false);
  const [lastScores, setLastScores] = useState<number[]>([]);

  const passedRef = useRef(false);
  const scoreSavedForRoundRef = useRef(false);

  const birdX = useMemo(() => SCREEN_WIDTH * 0.28, []);

  useEffect(() => {
    const loadScores = async () => {
      try {
        const raw = await AsyncStorage.getItem(SCORE_STORAGE_KEY);
        if (!raw) {
          setLastScores([]);
          return;
        }

        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setLastScores(parsed.slice(0, 5).map(Number).filter(n => !Number.isNaN(n)));
        }
      } catch {
        setLastScores([]);
      }
    };

    loadScores();
  }, []);

  useEffect(() => {
    const loop = setInterval(() => {
      if (!started || gameOver || showScores) return;

      setVelocity(v => v + GRAVITY);
      setBirdY(y => y + velocity);
      setPipeX(x => x - PIPE_SPEED);
    }, 16);

    return () => clearInterval(loop);
  }, [started, gameOver, velocity, showScores]);

  useEffect(() => {
    if (!started || gameOver || showScores) return;

    if (pipeX + PIPE_WIDTH < 0) {
      setPipeX(SCREEN_WIDTH + 20);
      setGapTop(randomGapTop());
      passedRef.current = false;
    }

    if (!passedRef.current && pipeX + PIPE_WIDTH < birdX) {
      passedRef.current = true;
      setScore(s => s + 1);
    }

    const birdTop = birdY;
    const birdBottom = birdY + BIRD_SIZE;
    const groundY = SCREEN_HEIGHT - GROUND_HEIGHT;

    if (birdTop <= 0 || birdBottom >= groundY) {
      setGameOver(true);
      return;
    }

    const overlapsPipeX = birdX + BIRD_SIZE > pipeX && birdX < pipeX + PIPE_WIDTH;
    const inGap = birdTop > gapTop && birdBottom < gapTop + PIPE_GAP;

    if (overlapsPipeX && !inGap) {
      setGameOver(true);
    }
  }, [birdY, pipeX, gapTop, started, gameOver, showScores, birdX]);

  useEffect(() => {
    const saveRoundScore = async () => {
      if (!gameOver || !started || scoreSavedForRoundRef.current) return;

      scoreSavedForRoundRef.current = true;
      const updatedScores = [score, ...lastScores].slice(0, 5);
      setLastScores(updatedScores);

      try {
        await AsyncStorage.setItem(SCORE_STORAGE_KEY, JSON.stringify(updatedScores));
      } catch {
        // ignore storage errors for now
      }
    };

    saveRoundScore();
  }, [gameOver, started, score, lastScores]);

  const resetGame = () => {
    setBirdY(SCREEN_HEIGHT * 0.45);
    setVelocity(0);
    setPipeX(SCREEN_WIDTH + 40);
    setGapTop(randomGapTop());
    setScore(0);
    setStarted(false);
    setGameOver(false);
    passedRef.current = false;
    scoreSavedForRoundRef.current = false;
  };

  const flap = () => {
    if (showScores) return;

    if (gameOver) {
      resetGame();
      return;
    }

    if (!started) {
      setStarted(true);
    }

    setVelocity(JUMP_VELOCITY);
  };

  if (showScores) {
    return (
      <SafeAreaView style={styles.wrapper}>
        <View style={styles.scoresScreen}>
          <Text style={styles.scoresTitle}>Last 5 Scores</Text>

          {lastScores.length === 0 ? (
            <Text style={styles.noScores}>No saved scores yet. Play a round!</Text>
          ) : (
            lastScores.map((savedScore, index) => (
              <View key={`${savedScore}-${index}`} style={styles.scoreRow}>
                <Text style={styles.scoreIndex}>#{index + 1}</Text>
                <Text style={styles.savedScoreValue}>{savedScore}</Text>
              </View>
            ))
          )}

          <Pressable style={styles.backButton} onPress={() => setShowScores(false)}>
            <Text style={styles.backButtonText}>Back to Game</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <Pressable style={styles.wrapper} onPress={flap}>
      <SafeAreaView style={styles.wrapper}>
        <View style={styles.sky}>
          <Pressable
            style={styles.scoresButton}
            onPress={() => setShowScores(true)}
            hitSlop={12}>
            <Text style={styles.scoresButtonText}>Scores</Text>
          </Pressable>

          <Text style={styles.score}>Score: {score}</Text>
          {!started && !gameOver && <Text style={styles.hint}>Tap to start</Text>}

          <View style={[styles.bird, {left: birdX, top: birdY}]} />

          <View
            style={[
              styles.pipe,
              {
                left: pipeX,
                height: gapTop,
              },
              styles.topPipe,
            ]}
          />

          <View
            style={[
              styles.pipe,
              {
                left: pipeX,
                top: gapTop + PIPE_GAP,
                height: SCREEN_HEIGHT - GROUND_HEIGHT - (gapTop + PIPE_GAP),
              },
            ]}
          />

          {gameOver && (
            <View style={styles.overlay}>
              <Text style={styles.gameOver}>Game Over, try again</Text>
              <Text style={styles.hint}>Tap to restart</Text>
            </View>
          )}
        </View>

        <View style={styles.ground} />
      </SafeAreaView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {flex: 1, backgroundColor: '#4ecbff'},
  sky: {flex: 1},
  ground: {height: GROUND_HEIGHT, backgroundColor: '#d1a15f'},
  bird: {
    position: 'absolute',
    width: BIRD_SIZE,
    height: BIRD_SIZE,
    borderRadius: BIRD_SIZE / 2,
    backgroundColor: '#ffde59',
    borderWidth: 2,
    borderColor: '#222',
  },
  pipe: {
    position: 'absolute',
    width: PIPE_WIDTH,
    backgroundColor: '#2bbf49',
    borderWidth: 2,
    borderColor: '#0f6f2a',
  },
  topPipe: {
    top: 0,
  },
  score: {
    marginTop: 8,
    textAlign: 'center',
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    textShadowColor: '#000',
    textShadowRadius: 4,
  },
  hint: {
    marginTop: 8,
    textAlign: 'center',
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  overlay: {
    position: 'absolute',
    top: '40%',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  gameOver: {
    fontSize: 44,
    fontWeight: '900',
    color: '#fff',
    textShadowColor: '#000',
    textShadowRadius: 6,
  },
  scoresButton: {
    position: 'absolute',
    right: 16,
    top: 14,
    zIndex: 20,
    backgroundColor: '#ffffffcc',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  scoresButtonText: {
    color: '#1f3a57',
    fontWeight: '800',
  },
  scoresScreen: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 28,
  },
  scoresTitle: {
    textAlign: 'center',
    fontSize: 34,
    fontWeight: '900',
    color: '#fff',
    textShadowColor: '#000',
    textShadowRadius: 5,
    marginBottom: 24,
  },
  noScores: {
    textAlign: 'center',
    marginTop: 24,
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  scoreRow: {
    backgroundColor: '#ffffffcc',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scoreIndex: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1f3a57',
  },
  savedScoreValue: {
    fontSize: 24,
    fontWeight: '900',
    color: '#10283f',
  },
  backButton: {
    marginTop: 24,
    alignSelf: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  backButtonText: {
    color: '#123659',
    fontWeight: '900',
    fontSize: 16,
  },
});
