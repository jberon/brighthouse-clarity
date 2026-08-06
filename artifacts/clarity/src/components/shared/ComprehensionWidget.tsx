import { useState } from 'react';
import { useRecordComprehension } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { X, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ComprehensionWidgetProps {
  context: string;
}

export function ComprehensionWidget({ context }: ComprehensionWidgetProps) {
  const [dismissed, setDismissed] = useState(false);
  const [step, setStep] = useState<'before' | 'after' | 'done'>('before');
  const recordMutation = useRecordComprehension();
  const { toast } = useToast();

  const handleScore = (score: number) => {
    recordMutation.mutate({
      data: {
        context,
        stage: step === 'before' ? 'before' : 'after',
        score
      }
    });

    if (step === 'before') {
      setStep('after');
    } else {
      setStep('done');
      toast({
        title: "Feedback recorded",
        description: "Thank you for helping us improve our explanations.",
      });
      setTimeout(() => setDismissed(true), 3000);
    }
  };

  if (dismissed) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 bg-card border shadow-lg rounded-lg p-4 w-80 animate-in slide-in-from-bottom-5">
      <Button 
        variant="ghost" 
        size="icon" 
        className="absolute top-2 right-2 w-6 h-6"
        onClick={() => setDismissed(true)}
      >
        <X className="w-4 h-4 text-muted-foreground" />
      </Button>

      {step !== 'done' && (
        <>
          <h4 className="text-sm font-semibold mb-3 pr-6">
            {step === 'before' ? "How clear was this topic before reading?" : "How clear is this topic now?"}
          </h4>
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Not clear</span>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map(num => (
                <button
                  key={num}
                  onClick={() => handleScore(num)}
                  className="w-8 h-8 rounded-full border flex items-center justify-center text-sm font-medium hover:bg-secondary hover:text-white hover:border-secondary transition-colors"
                >
                  {num}
                </button>
              ))}
            </div>
            <span className="text-xs text-muted-foreground">Very clear</span>
          </div>
        </>
      )}

      {step === 'done' && (
        <div className="flex flex-col items-center justify-center py-2 text-center">
          <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center mb-2 text-green-700">
            <Check className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium">Thank you for your feedback!</p>
        </div>
      )}
    </div>
  );
}
