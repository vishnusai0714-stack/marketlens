import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonStyles } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { EmptyState } from '../components/ui/empty-state';
import { useDocumentTitle } from '../hooks/use-document-title';

export function NotFoundPage() {
  useDocumentTitle('Page not found');

  return (
    <Card>
      <EmptyState
        icon={Compass}
        title="This page is off the map"
        description="The page you are looking for does not exist, or it has moved somewhere else in the workspace."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Link to="/" className={buttonStyles({ variant: 'secondary', size: 'md' })}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Dashboard
            </Link>
            <Link to="/competitors" className={buttonStyles({ size: 'md' })}>
              Browse competitors
            </Link>
          </div>
        }
        className="py-24"
      />
    </Card>
  );
}
