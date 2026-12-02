import { PrototypeEnding, useRoute as useHashRoute, useSmoothScroll } from './trinity/kit';
import { MotionConfig } from 'motion/react';
import { StudentApp } from './student/StudentApp';

function Pages() {
  return (
    <MotionConfig reducedMotion="user">
      <StudentApp />
    </MotionConfig>
  );
}

/** Every page ends with the other models of this prototype, then every other Trinity Tech prototype. */
export default function App() {
  useSmoothScroll();
  useHashRoute();
  return (
    <>
      <Pages />
      <PrototypeEnding proto="quiz" current={undefined} models={[]} />
    </>
  );
}
