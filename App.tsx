import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Dimensions,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const {width: SCREEN_WIDTH, height: SCREEN_HEIGHT} = Dimensions.get('window');

const BIRD_SIZE = 34;
const PIPE_WIDTH = 60;
const PIPE_GAP = 170;
const GROUND_HEIGHT = 90;
const GRAVITY = 0.6;
const JUMP_VELOCITY = -8.5;
const PIPE_SPEED = 2.8;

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

  const passedRef = useRef(false);

  const birdX = useMemo(() => SCREEN_WIDTH * 0.28, []);

  useEffect(() => {
    const loop = setInterval(() => {
      if (!started || gameOver) return;

      setVelocity(v => v + GRAVITY);
      setBirdY(y => y + velocity);
      setPipeX(x => x - PIPE_SPEED);
    }, 16);

    return () => clearInterval(loop);
  }, [started, gameOver, velocity]);

  useEffect(() => {
    if (!started || gameOver) return;

    // Recycle pipe
    if (pipeX + PIPE_WIDTH < 0) {
      setPipeX(SCREEN_WIDTH + 20);
      setGapTop(randomGapTop());
      passedRef.current = false;
    }

    // Score when passed center of pipe
    if (!passedRef.current && pipeX + PIPE_WIDTH < birdX) {
      passedRef.current = true;
      setScore(s => s + 1);
    }

    const birdTop = birdY;
    const birdBottom = birdY + BIRD_SIZE;
    const groundY = SCREEN_HEIGHT - GROUND_HEIGHT;

    // Ground / ceiling collision
    if (birdTop <= 0 || birdBottom >= groundY) {
      setGameOver(true);
      return;
    }

    // Pipe collision
    const overlapsPipeX = birdX + BIRD_SIZE > pipeX && birdX < pipeX + PIPE_WIDTH;
    const inGap = birdTop > gapTop && birdBottom < gapTop + PIPE_GAP;

    if (overlapsPipeX && !inGap) {
      setGameOver(true);
    }
  }, [birdY, pipeX, gapTop, started, gameOver, birdX]);

  const flap = () => {
    if (gameOver) {
      // restart
      setBirdY(SCREEN_HEIGHT * 0.45);
      setVelocity(0);
      setPipeX(SCREEN_WIDTH + 40);
      setGapTop(randomGapTop());
      setScore(0);
      setStarted(false);
      setGameOver(false);
      passedRef.current = false;
      return;
    }

    if (!started) {
      setStarted(true);
    }

    setVelocity(JUMP_VELOCITY);
  };

  return (
    <Pressable style={styles.wrapper} onPress={flap}>
      <SafeAreaView style={styles.wrapper}>
        <View style={styles.sky}>
          <Text style={styles.score}>Score: {score}</Text>
          {!started && !gameOver && <Text style={styles.hint}>Tap to start</Text>}

          <View style={[styles.bird, {left: birdX, top: birdY}]} />

          {/* Top pipe */}
          <View
            style={[
              styles.pipe,
              {
                left: pipeX,
                height: gapTop,
                top: 0,
              },
            ]}
          />

          {/* Bottom pipe */}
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
});
