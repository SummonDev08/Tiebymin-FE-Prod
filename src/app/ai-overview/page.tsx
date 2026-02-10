"use client";

// React and Next.js imports
import {
  Suspense,
  useEffect,
  useState,
  useMemo,
  useCallback,
  memo,
  ReactNode,
} from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic"; // Import for Lazy Loading

// UI Components
import { Navbar } from "@/components/component-landing/navbar";
import { Skeleton } from "@/components/ui/skeleton";

// Feature Components - Lazy load heavy components
const AnalysisTabs = dynamic(
  () => import("@/components/sections/AnalysisTabs")
);
const ProductRecommendationsSection = dynamic(
  () => import("@/components/sections/ProductRecommendationsSection")
);
const UserProfileSection = dynamic(
  () => import("@/components/sections/UserProfileSection")
);

// Import tab components directly to prevent re-renders
import ShapeSection from "@/components/sections/ShapeSection";
import ColorToneSection from "@/components/sections/ColorToneSection";
import BodySection from "@/components/sections/BodySection";
import CelebrityMatchSection from "@/components/sections/CelebrityMatchSection";
import TipsSection from "@/components/sections/TipsSection";

// Separate component for tab content to isolate from progress updates
const TabContentRenderer = memo(
  ({ tabId, content }: { tabId: string; content: ReactNode }) => {
    return content;
  }
);

TabContentRenderer.displayName = "TabContentRenderer";

const ErrorModal = dynamic(() =>
  import("@/components/sections/error-modal").then((mod) => ({
    default: mod.ErrorModal,
  }))
);
const FeedbackModal = dynamic(() =>
  import("@/components/sections/feedback-modal").then((mod) => ({
    default: mod.default,
  }))
);
// Payment modal removed

// Hooks
import {
  useAnalysisData,
  usePerformFullAnalysis,
} from "@/hooks/useAnalysisData";
import { useAuthCheck } from "@/hooks/useAuthCheck";
import { useProductRecommendations } from "@/hooks/useProductRecommendations";
import { useStoryHandler } from "@/hooks/useStoryHandler";
import { useUserData } from "@/hooks/useUserData";

// Types and Constants
import { analysisTabs } from "@/lib/mock-data";
import { AnalysisResult } from "@/types/analysis";
import TabAnimation from "./TabAnimation";

// --- SKELETON COMPONENTS for <Suspense> ---
// These are simple placeholders shown while data is loading.
const UserProfileSkeleton = () => (
  <div className="bg-gray-300 2xl:w-[550px] xl:w-[550px] md:w-full md:h-[250px] 2xl:h-[700px] xl:h-[700px] lg:h-full rounded-3xl animate-pulse">
    <div className="p-5">
      <div className="w-full h-[200px] md:h-[200px] lg:h-[280px] bg-gray-400 rounded-xl mb-4"></div>
      <div className="space-y-3">
        <div className="h-8 bg-gray-400 rounded w-3/4"></div>
        <div className="h-4 bg-gray-400 rounded w-full"></div>
        <div className="h-4 bg-gray-400 rounded w-2/3"></div>
        <div className="flex gap-3 mt-4">
          <div className="h-10 bg-gray-400 rounded-lg flex-1"></div>
          <div className="h-10 bg-gray-400 rounded-lg flex-1"></div>
        </div>
      </div>
    </div>
  </div>
);

const AnalysisContentSkeleton = () => (
  <div className="w-full animate-pulse">
    <div className="h-12 bg-gray-300 rounded-lg mb-4"></div>
    <div className="h-96 bg-gray-300 rounded-lg"></div>
  </div>
);

function BeautyAnalysisPageInner() {
  // UI State
  const [activeTab, setActiveTab] = useState(0);
  const [visitedTabs, setVisitedTabs] = useState(new Set<string>());
  const [isFeedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [isErrorModalOpen, setIsErrorModalOpen] = useState(false);
  const [errorModalMessage, setErrorModalMessage] = useState("");
  const [isLockedModalOpen, setIsLockedModalOpen] = useState(false);

  // Payment State removed

  // URL parameter handling
  const searchParams = useSearchParams();
  const resultId = searchParams.get("result_id");
  const statusCode = searchParams.get("status_code");
  const transactionStatus = searchParams.get("transaction_status");

  // Determine if this is a payment redirect (legacy)
  const paymentRedirect = false;

  // Fallback result ID
  const [fallbackResultId, setFallbackResultId] = useState<string | null>(null);
  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedResultId = localStorage.getItem("analysisResultId");
      setFallbackResultId(resultId || storedResultId);
    }
  }, [resultId]);

  // Custom hooks
  const { userName, userId, logout, fetchUserData } = useUserData();
  const { isAuthChecking } = useAuthCheck({
    redirectTo: "/register",
    autoRedirect: false, // Don't auto-redirect, let the component handle it
    fetchUserData: true,
  });
  const { isGeneratingStory, storyProgress, handleDownloadStory } =
    useStoryHandler();

  // Proper logout function using the hook
  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      // Fallback: clear localStorage and redirect manually if API call fails
      if (typeof window !== "undefined") {
        localStorage.clear();
        window.location.href = "/login";
      }
    }
  };

  // Payment flow removed - directly use resultId or fallback
  const finalResultId = resultId || fallbackResultId;
  const isValidResultId =
    finalResultId &&
    typeof finalResultId === "string" &&
    finalResultId.length > 0;

  // Determine access source
  const getAccessSource = () => {
    if (resultId) {
      return "profile";
    } else {
      return "registration";
    }
  };

  const accessSource = getAccessSource();

  const {
    data: analysisResult,
    isLoading,
    error: analysisError,
    isError: analysisIsError,
  } = useAnalysisData(isValidResultId && finalResultId ? finalResultId : null, {
    onError: (err) => {
      // Don't auto-show error modal here; handled in useEffect for better context (e.g., profile vs registration)
      // Only show for cases with valid ID but fetch failed
      if (finalResultId && isValidResultId && accessSource !== "profile") {
        setErrorModalMessage(
          err.message || "Terjadi kesalahan saat memuat data analisis"
        );
        setIsErrorModalOpen(true);
      }
    },
  });

  // Payment and error handling - consolidated after all hooks
  useEffect(() => {
    // Defensive check to ensure variables are defined (prevents TDZ errors)
    if (
      typeof isAuthChecking === "undefined" ||
      typeof analysisIsError === "undefined" ||
      analysisError === undefined
    ) {
      return;
    }

    if (!isAuthChecking) {
      // Handle analysis fetch errors specifically for profile access
      if (analysisIsError && accessSource === "profile" && analysisError) {
        let errorMsg = "Analisis tidak dapat diakses. ";
        if (analysisError.message?.includes("Akses ditolak")) {
          errorMsg +=
            "Pastikan Anda mengakses analisis milik Anda.";
        } else if (analysisError.message?.includes("tidak ditemukan")) {
          errorMsg +=
            "ID analisis tidak valid. Kembali ke profil dan pilih ulang.";
        } else {
          errorMsg += analysisError.message || "Terjadi kesalahan akses.";
        }
        setErrorModalMessage(errorMsg);
        setIsErrorModalOpen(true);
        return;
      }
    }
  }, [
    isAuthChecking,
    isValidResultId,
    analysisIsError,
    accessSource,
    analysisError,
  ]);

  // Fetch user data when component mounts to ensure userName is updated
  useEffect(() => {
    if (!isAuthChecking && !isLoading) {
      fetchUserData();
    }
  }, [isAuthChecking, isLoading, fetchUserData]);

  // Handle session expiration and authentication errors
  useEffect(() => {
    if (!isAuthChecking && analysisError) {
      // Check if it's an authentication error (401)
      const isAuthError =
        (analysisError as { response?: { status?: number } })?.response
          ?.status === 401;

      if (isAuthError) {
        // Clear all localStorage data and logout
        handleLogout();
        return;
      }
    }
  }, [isAuthChecking, analysisError, handleLogout]);

  // Analysis data and mutations
  // useCreatePayment removed

  const { userData, userPhotoUrl, rawAnalysisData }: AnalysisResult =
    analysisResult || {
      userData: null,
      userPhotoUrl: null,
      rawAnalysisData: null,
    };

  // Determine which image to use based on access source and availability
  const getDisplayImage = () => {
    if (typeof window === "undefined")
      return analysisResult?.userPhotoUrl || null;

    // Jika alur registrasi, prioritaskan localStorage
    if (accessSource === "registration") {
      const capturedImage = localStorage.getItem("capturedImage");
      const uploadedImage = localStorage.getItem("uploadedImage");
      if (capturedImage || uploadedImage) {
        return capturedImage || uploadedImage;
      }
    }

    // Gunakan URL langsung dari API
    const apiUrl = analysisResult?.userPhotoUrl;

    // Validate URL before returning
    if (apiUrl) {
      try {
        new URL(apiUrl); // This will throw if URL is invalid
        return apiUrl;
      } catch (error) {
        return null;
      }
    }

    return null;
  };

  const displayImage = getDisplayImage();

  // Payment clean up effect removed

  // Product recommendations
  const { sortedProducts, recommendationFilter, handleFilterChange } =
    useProductRecommendations(
      finalResultId,
      rawAnalysisData?.body_shape_id?.toString(),
      rawAnalysisData?.face_shape_id?.toString()
    );

  // Story generation handler - using existing hook
  const handleStoryDownload = () => {
    handleDownloadStory(finalResultId);
  };

  // Payment handler
  // Payment handler removed

  // Helper function to get image blob
  const getImageBlob = async (
    capturedImage: string | null,
    uploadedImage: string | null
  ): Promise<Blob | null> => {
    if (capturedImage) {
      const response = await fetch(capturedImage);
      return await response.blob();
    } else if (uploadedImage) {
      const response = await fetch(uploadedImage);
      return await response.blob();
    }
    return null;
  };

  // UI Effects
  useEffect(() => {
    if (activeTab !== null) {
      const currentTabId = analysisTabs[activeTab]?.id;
      if (currentTabId) {
        setVisitedTabs((prev) => new Set(prev).add(currentTabId));
      }
    }
  }, [activeTab]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const feedbackSubmitted = localStorage.getItem("feedbackSubmitted");
    const feedbackDismissed = localStorage.getItem("feedbackDismissed");
    if (
      visitedTabs.size === analysisTabs.length &&
      !feedbackSubmitted &&
      !feedbackDismissed
    ) {
      setFeedbackModalOpen(true);
    }
  }, [visitedTabs]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const feedbackDismissed = localStorage.getItem("feedbackDismissed");
    if (feedbackDismissed === "true") {
      setFeedbackModalOpen(false);
    }
  }, []);

  useEffect(() => {
    setIsLockedModalOpen(false);
  }, [
    resultId,
    isLoading,
    analysisError,
    userData,
    userPhotoUrl,
    rawAnalysisData,
  ]);

  // Data cleanup effects
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!isLoading && !analysisIsError && userData && finalResultId) {
      const clearDataTimer = setTimeout(() => {
        // Clear registration data
        localStorage.removeItem("registration-steps-progress");
        localStorage.removeItem("registration-current-step");

        // Clear analysisResultId for non-payment flows to prevent interference
        localStorage.removeItem("analysisResultId");

        // Clean up tiebymin-analysis-data removed
      }, 2000);

      return () => clearTimeout(clearDataTimer);
    }
  }, [
    isLoading,
    analysisIsError,
    userData,
    finalResultId,
  ]);

  // Memoize the tab content to prevent re-renders when progress updates
  const memoizedTabContent = useMemo(() => {
    const analysisData = rawAnalysisData;
    if (!analysisData) return null;

    return {
      shape: (
        <Suspense
          fallback={
            <div className="animate-pulse h-64 bg-gray-200 rounded-lg"></div>
          }
        >
          <ShapeSection
            shapeId={analysisData.face_shape_id?.toString() || "1"}
          />
        </Suspense>
      ),
      color: (
        <Suspense
          fallback={
            <div className="animate-pulse h-64 bg-gray-200 rounded-lg"></div>
          }
        >
          <ColorToneSection
            colorAnalysisId={analysisData.color_analysis_id?.toString() || "1"}
          />
        </Suspense>
      ),
      body: (
        <Suspense
          fallback={
            <div className="animate-pulse h-64 bg-gray-200 rounded-lg"></div>
          }
        >
          <BodySection
            bodyShapeId={analysisData.body_shape_id?.toString() || "1"}
            bmiCategoryId={analysisData.bmi_category_id?.toString() || "1"}
            bmiResult={{
              value: userData?.bmi?.value || 0,
            }}
          />
        </Suspense>
      ),
      celebrity: (
        <Suspense
          fallback={
            <div className="animate-pulse h-64 bg-gray-200 rounded-lg"></div>
          }
        >
          <CelebrityMatchSection
            celebrityId={
              analysisData.celebrity_id
                ? analysisData.celebrity_id.toString()
                : null
            }
          />
        </Suspense>
      ),
      tips: (
        <Suspense
          fallback={
            <div className="animate-pulse h-64 bg-gray-200 rounded-lg"></div>
          }
        >
          <TipsSection
            analysisData={{
              ...analysisData,
              face_shape_id: analysisData.face_shape_id?.toString() || "1",
              color_analysis_id:
                analysisData.color_analysis_id?.toString() || "1",
              body_shape_id: analysisData.body_shape_id?.toString() || "1",
              bmi_category_id: analysisData.bmi_category_id?.toString() || "1",
            }}
          />
        </Suspense>
      ),
    };
  }, [rawAnalysisData, userData?.bmi?.value]);

  const renderContent = useCallback(
    (tabId: string) => {
      if (!memoizedTabContent) return null;
      const content =
        memoizedTabContent[tabId as keyof typeof memoizedTabContent] ||
        memoizedTabContent.shape;
      return <TabContentRenderer key={tabId} tabId={tabId} content={content} />;
    },
    [memoizedTabContent]
  );

  // Show loading while checking authentication
  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-[#f0f0f0] flex items-center justify-center">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#323232]"></div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Preload critical resources */}
      {displayImage && (
        <link
          rel="preload"
          href={displayImage}
          as="image"
          fetchPriority="high"
        />
      )}
      <link
        rel="preconnect"
        href="//minecraft-server-tiebymin-minio.dgrttk.easypanel.host"
        crossOrigin=""
      />

      <div className="min-h-screen bg-[#f0f0f0] min-w-full w-full bg-repeat">
        <Navbar />

        <main className="w-full py-8 lg:py-4 pt-[80px] px-[20px] 2xl:container 2xl:mx-auto">
          <div className="flex flex-col md:flex-col xl:flex-row w-full mb-3 md:mb-6 lg:mb-10 gap-3 md:gap-6 xl:gap-[50px] mt-3 md:mt-6 lg:mt-[100px] xl:mt-[160px]">
            {/* --- PERFORMANCE: Suspense for LCP Element --- */}
            {/* The UI streams to the user. This skeleton appears instantly while the actual profile data loads. */}
            {/* This drastically improves LCP and user experience. */}
            <Suspense fallback={<UserProfileSkeleton />}>
              <UserProfileSection
                userName={userName}
                userPhotoUrl={displayImage}
                resultId={finalResultId}
                onDownloadStory={handleStoryDownload}
                isGeneratingStory={isGeneratingStory}
                storyProgress={storyProgress}
              />
            </Suspense>

            <div
              className={`w-full`}
            >
              {/* --- PERFORMANCE: Suspense for Analysis Content --- */}
              <Suspense fallback={<AnalysisContentSkeleton />}>
                {isLoading ? (
                  <AnalysisContentSkeleton />
                ) : (
                  <div>
                    <AnalysisTabs
                      activeTab={activeTab}
                      onTabChange={setActiveTab}
                    />

                    <div className="mt-[16px] lg:mt-[50px] relative overflow-hidden">
                      <TabAnimation activeTab={activeTab}>
                        {renderContent(analysisTabs[activeTab].id)}
                      </TabAnimation>
                    </div>
                  </div>
                )}
              </Suspense>
            </div>
          </div>

          {/* This can also be wrapped in Suspense if product loading is slow */}
          <div className={""}>
            <ProductRecommendationsSection
              sortedProducts={sortedProducts}
              recommendationFilter={recommendationFilter}
              onFilterChange={handleFilterChange}
            />
          </div>
        </main>
        <FeedbackModal
          isOpen={isFeedbackModalOpen}
          onClose={() => setFeedbackModalOpen(false)}
          userId={userId}
          analysisResultId={finalResultId || ""}
        />
        <ErrorModal
          isOpen={isErrorModalOpen}
          onClose={() => setIsErrorModalOpen(false)}
          errorMessage={errorModalMessage}
          onLogout={handleLogout}
        />
        {/* PaymentModal removed */}
      </div>
    </>
  );
}

export default function BeautyAnalysisPage() {
  // The top-level Suspense remains a good pattern for the whole page.
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50">
          <Skeleton className="h-screen w-full" />
        </div>
      }
    >
      <BeautyAnalysisPageInner />
    </Suspense>
  );
}
