// A picture the question needs (Bailey & Love). Tapping opens it full size.
const QuestionImage = ({ image }: { image: { src: string, alt: string } }) => (
  <a href={image.src} target="_blank" rel="noopener" className="block w-fit mx-auto mb-6 cursor-zoom-in">
    {/* eslint-disable-next-line @next/next/no-img-element -- pre-converted WebP; next/image would spend the Hobby transform quota */}
    <img src={image.src} alt={image.alt} className="max-w-full h-auto max-h-[440px] rounded-lg border border-input bg-white" />
  </a>
)

export default QuestionImage
