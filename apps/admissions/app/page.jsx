import Explorer from '../components/Explorer';
import catalogue from '../data/catalogue.generated.json';
import directories from '../data/directories.json';

export default function Home() {
  return <Explorer catalogue={catalogue} directories={directories} />;
}
