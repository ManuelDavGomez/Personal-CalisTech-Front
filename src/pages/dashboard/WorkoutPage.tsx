import { WorkoutPageView } from "./workout/WorkoutPageView";
import { useWorkoutPageController } from "./workout/useWorkoutPageController";

const WorkoutPage = () => {
  const page = useWorkoutPageController();
  return <WorkoutPageView {...page} />;
};

export default WorkoutPage;
