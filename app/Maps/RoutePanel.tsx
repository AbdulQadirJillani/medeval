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

// The map's controls, also drawn in the homepage film
const RoutePanel = ({ value, onChange, onReset }: Props) => (
  <div className="absolute top-5 right-5 z-50 bg-background p-3 rounded-lg shadow-accent shadow-lg ring ring-accent">
    <div className="flex flex-col gap-2">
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
