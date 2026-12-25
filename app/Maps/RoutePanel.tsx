import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { routes } from './routes';

export const routeLabel = (key: string) => key.charAt(0).toUpperCase() + key.slice(1)

type Props = {
  value: string,
  onChange?: (value: string) => void,
  onReset?: () => void
}

// The map's controls, also drawn in the homepage film: a bar above the map on phones, a box in its corner from md up
const RoutePanel = ({ value, onChange, onReset }: Props) => (
  <div className="relative z-50 bg-background px-3.5 py-2.5 border-b md:absolute md:top-5 md:right-5 md:p-3 md:border-b-0 md:rounded-lg md:shadow-accent md:shadow-lg md:ring md:ring-accent">
    <div className="flex flex-row-reverse items-center gap-2 md:flex-col md:items-stretch">
      <Button onClick={onReset} size={'sm'} variant="brand">
        Reset View
      </Button>
      <Select onValueChange={onChange} value={value}>
        <SelectTrigger className='w-full'>
          <SelectValue placeholder="Select a Route..." />
        </SelectTrigger>
        <SelectContent className='h-[40svh]'>
          {Object.keys(routes).map((key) => (
            <SelectItem key={key} value={key}>
              {routeLabel(key)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  </div>
);

export default RoutePanel;
