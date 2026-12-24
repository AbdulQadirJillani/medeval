import Books from "./(BookBank)/BookBank/Books";
import { subjects } from "./(BookBank)/BookBank/subjects";
import PastPaper from "./(PastPapers)/PastPaper";
import { MODULE_ORDER } from "./(PastPapers)/pastPapers";
import LinkGrid from "./_components/LinkGrid";
import ContinueStrip from "./_Homepage/ContinueStrip";
import Footer from "./_Homepage/Footer";
import Hero from "./_Homepage/Hero";
import { BooksFilm, MapsFilm, PapersFilm } from "./_Homepage/films";
import { papersSample } from "./_Homepage/films/papersSample";
import Section from "./_Homepage/Section";
import physiology from "@/Database/BookBank/physiology.json";

export default function Home() {
  const modules = Object.entries(MODULE_ORDER).flatMap(([year, mods]) => mods.map(m => `${year}/${m}`))
  const headingP = 'Past Papers'
  const listP = [
    "Access exams from all years and all modules",
    "Study with compiled papers or focus on individual modules",
    "Resume anytime, without losing progress",
    "Receive detailed performance insights after each attempt"
  ]
  const indexP = 0

  const headingB = 'Book Bank'
  const listB = [
    "A comprehensive digital library of essential medical textbooks",
    "All resources available in downloadable PDF format",
    "Organized for quick access throughout your med school journey",
    "Available anytime, anywhere"
  ]
  const indexB = 1

  const headingM = 'Campus & Hospital Maps'
  const listM = [
    "Interactive hospital and campus navigation at your fingertips",
    "Explore the entire hospital layout with ease",
    "Find wards and locations instantly using the dropdown",
    "Never get lost again — precise routes for stress-free navigation",
  ]
  const indexM = 2

  return (
    <>
      <ContinueStrip modules={modules} />
      <Hero />
      <Section heading={headingP} list={listP} index={indexP}>
        <PapersFilm sample={papersSample()} year={<PastPaper annual="1st-year" />} />
      </Section>
      <Section heading={headingB} list={listB} index={indexB}>
        <BooksFilm books={<Books subjects={physiology.slice(0, 8)} />} subjects={<LinkGrid items={subjects} basePath="/BookBank" />} />
      </Section>
      <Section heading={headingM} list={listM} index={indexM}>
        <MapsFilm />
      </Section>
      <Footer />
    </>
  );
}
