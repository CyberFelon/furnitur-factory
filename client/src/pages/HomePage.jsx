import Hero from '../components/home/Hero.jsx';
import FeatureStrip from '../components/home/FeatureStrip.jsx';
import Collections from '../components/home/Collections.jsx';
import Spotlight from '../components/home/Spotlight.jsx';
import Materials from '../components/home/Materials.jsx';
import CtaBand from '../components/home/CtaBand.jsx';

export default function HomePage() {
  return (
    <>
      <Hero />
      <FeatureStrip />
      <Collections />
      <Spotlight />
      <Materials />
      <CtaBand />
    </>
  );
}
