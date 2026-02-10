"use client";

import { Button } from "@/components/ui/button";
import { useAnalysis } from "@/context/AnalysisContext";
import { useBodyShapes } from "@/hooks/useAnalysisData";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { BodyType } from "@/types";
import { ChevronRight, RefreshCcw } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";

const BodyTypeSkeleton = ({ count = 6 }) => {
  const topRowCount = Math.ceil(count / 2);
  const bottomRowCount = count - topRowCount;
  const topRow = Array(topRowCount).fill(0);
  const bottomRow = Array(bottomRowCount).fill(0);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-lg mx-auto px-2 md:px-0 lg:order-2">
      <div className="flex flex-col justify-between w-full gap-4 sm:gap-8 animate-pulse">
        <div className="flex flex-wrap sm:flex-nowrap gap-4 justify-center w-full">
          {topRow.map((_, i) => (
            <div
              key={i}
              className="flex flex-col items-center flex-1 min-w-[100px]"
            >
              <div className="relative mb-2 flex h-40 xs:h-48 sm:h-64 w-20 xs:w-24 sm:w-32 items-center justify-center">
                <div className="absolute inset-0 bg-gray-300/50 rounded-lg" />
              </div>
              <div className="h-4 w-20 bg-gray-300/50 rounded"></div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap sm:flex-nowrap gap-4 justify-center w-full">
          {bottomRow.map((_, i) => (
            <div
              key={i}
              className="flex flex-col items-center flex-1 min-w-[100px]"
            >
              <div className="relative mb-2 flex h-40 xs:h-48 sm:h-64 w-20 xs:w-24 sm:w-32 items-center justify-center">
                <div className="absolute inset-0 bg-gray-300/50 rounded-lg" />
              </div>
              <div className="h-4 w-20 bg-gray-300/50 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface BodyShapeStepProps {
  onNext: () => void;
}

export default function BodyShapeStep({ onNext }: BodyShapeStepProps) {
  const { analysisData, setAnalysisData } = useAnalysis();
  const {
    data: allBodyTypes = [],
    isLoading,
    error,
    refetch
  } = useBodyShapes();

  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const [hasInitialized, setHasInitialized] = useState(false);

  useEffect(() => {
    // Set default selection if not already set and data is available
    if (
      allBodyTypes.length > 0 &&
      !analysisData.body_shape_id &&
      !hasInitialized
    ) {
      handleSelectBodyType(allBodyTypes[0].id);
      setHasInitialized(true);
    }
    // If ID exists but isn't in current list (rare case of stale ID), verify it
    else if (
      allBodyTypes.length > 0 &&
      analysisData.body_shape_id &&
      !allBodyTypes.find(t => t.id === analysisData.body_shape_id)
    ) {
      // If persisted ID is invalid, reset to first available
      handleSelectBodyType(allBodyTypes[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allBodyTypes, hasInitialized]);

  const handleSelectBodyType = (typeId: string) => {
    setAnalysisData((prev) => ({ ...prev, body_shape_id: typeId }));

    // Store body_shape_id in tiebymin-analysis-data localStorage
    const currentData = localStorage.getItem("tiebymin-analysis-data");
    const parsedData = currentData ? JSON.parse(currentData) : {};
    const updatedData = {
      ...parsedData,
      body_shape_id: typeId,
    };
    localStorage.setItem("tiebymin-analysis-data", JSON.stringify(updatedData));
  };

  const selectedTypeId = analysisData.body_shape_id;
  const selectedType = allBodyTypes.find((type) => type.id === selectedTypeId);

  const topRow = allBodyTypes.slice(0, Math.ceil(allBodyTypes.length / 2));
  const bottomRow = allBodyTypes.slice(Math.ceil(allBodyTypes.length / 2));

  if (error)
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center bg-transparent text-gray-800 p-4">
        <p className="text-red-500 font-bold mb-4 text-center bg-white/50 p-4 rounded-lg backdrop-blur-sm">
          Gagal mengambil data bentuk tubuh: {(error as Error).message}
        </p>
        <Button
          onClick={() => refetch()}
          className="bg-[#323232] text-white hover:bg-gray-700 flex items-center gap-2"
        >
          <RefreshCcw size={16} />
          Coba Lagi
        </Button>
      </div>
    );

  return (
    <div className="w-full lg:flex-1">
      {isDesktop ? (
        <div className="w-full mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:items-start">
          <div className="lg:order-1">
            {isLoading ? (
              <BodyTypeSkeleton
                count={6}
              />
            ) : allBodyTypes.length === 0 ? (
              <div className="text-center p-8 bg-white/30 rounded-xl backdrop-blur-sm">
                <p className="text-lg font-bold text-[#323232]">Tidak ada data bentuk tubuh ditemukan.</p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center w-full max-w-lg mx-auto gap-4 sm:gap-8">
                <div className="flex flex-wrap sm:flex-nowrap gap-3 sm:gap-4 justify-center w-full">
                  {topRow.map((type) => (
                    <div
                      key={type.id}
                      onClick={() => handleSelectBodyType(type.id)}
                      className="cursor-pointer flex flex-col items-center flex-1 min-w-[90px] max-w-[120px]"
                    >
                      <div className="relative mb-2 flex h-36 xs:h-40 sm:h-64 w-16 xs:w-20 sm:w-32 items-center justify-center">
                        <div
                          className={`absolute inset-0 transition-opacity duration-300 rounded-lg ${selectedTypeId === type.id
                              ? "opacity-100 bg-gradient-to-b from-[#f0f0f0]/90 to-transparent"
                              : "opacity-0"
                            }`}
                        />
                        <Image
                          src={type.link_picture}
                          alt={`${type.name} body type`}
                          layout="fill"
                          objectFit="contain"
                          className="relative z-10"
                        />
                      </div>
                      <p
                        className={`text-xs sm:text-sm text-center ${selectedTypeId === type.id
                            ? "text-[#323232] font-bold"
                            : "text-[#323232]"
                          }`}
                      >
                        {type.name}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap sm:flex-nowrap gap-3 sm:gap-4 justify-center w-full">
                  {bottomRow.map((type) => (
                    <div
                      key={type.id}
                      onClick={() => handleSelectBodyType(type.id)}
                      className="cursor-pointer flex flex-col items-center flex-1 min-w-[90px] max-w-[120px]"
                    >
                      <div className="relative mb-2 flex h-36 xs:h-40 sm:h-64 w-16 xs:w-20 sm:w-32 items-center justify-center">
                        <div
                          className={`absolute inset-0 transition-opacity duration-300 rounded-lg ${selectedTypeId === type.id
                              ? "opacity-100 bg-gradient-to-b from-[#f0f0f0]/90 to-transparent"
                              : "opacity-0"
                            }`}
                        />
                        <Image
                          src={type.link_picture}
                          alt={`${type.name} body type`}
                          layout="fill"
                          objectFit="contain"
                          className="relative z-10"
                        />
                      </div>
                      <p
                        className={`text-xs sm:text-sm text-center ${selectedTypeId === type.id
                            ? "text-[#323232] font-bold"
                            : "text-[#323232]"
                          }`}
                      >
                        {type.name}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="bg-[#f0f0f0] backdrop-blur-sm shadow-xl rounded-t-2xl lg:rounded-2xl border-0 p-[25px] lg:order-2 flex flex-col">
            {isLoading ? (
              <div className="w-full animate-pulse space-y-4">
                <div className="h-8 bg-gray-300 rounded w-1/3"></div>
                <div className="h-48 bg-gray-300 rounded w-full"></div>
                <div className="h-4 bg-gray-300 rounded w-full"></div>
                <div className="h-4 bg-gray-300 rounded w-full"></div>
              </div>
            ) : !selectedType ? (
              <div className="text-center py-10">
                <p className="text-gray-500">Pilih bentuk tubuh untuk melihat detail</p>
              </div>
            ) : (
              <>
                <div className="flex-1">
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#323232] font-oswald text-left">
                    {selectedType.name}
                  </h2>

                  {/* Selected Body Shape Image */}
                  <div className="flex justify-center my-4">
                    <div className="relative w-32 h-40 sm:w-40 sm:h-48 overflow-hidden ">
                      <Image
                        src={selectedType.link_picture}
                        alt={`${selectedType.name} body shape`}
                        fill
                        className="object-contain"
                        priority
                      />
                    </div>
                  </div>

                  <p className="text-[#323232] text-lg my-4 leading-relaxed text-left">
                    {selectedType.penjelasan_body_shape}
                  </p>
                  <h3 className="font-bold text-[#323232] text-xl mb-2 text-left">
                    Karakteristik
                  </h3>
                  <div className="space-y-2">
                    {selectedType.karakteristik
                      .split("-")
                      .filter((c) => c.trim() !== "")
                      .map((char, index) => (
                        <div
                          key={index}
                          className="flex text-xs lg:text-lg text-[#323232] font-poppins"
                        >
                          <span className="mr-2">•</span>
                          <span>{char.trim()}</span>
                        </div>
                      ))}
                  </div>
                </div>

                <button
                  className="w-full flex items-center justify-center bg-[#323232] text-[#f0f0f0] rounded-xl py-5 font-bold hover:bg-gray-700 mt-5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={onNext}
                  disabled={!selectedType}
                >
                  <span className="font-bold font-poppins text-[#f0f0f0]">
                    Selanjutnya
                  </span>
                  <ChevronRight />
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="w-full mx-auto flex flex-col h-full">
          <div className="bg-[#f0f0f0] lg:min-h-full min-h-[73vh] backdrop-blur-sm shadow-xl rounded-t-2xl lg:rounded-2xl border-0 py-6 px-4 sm:py-8 sm:px-5 md:py-10 md:px-8 lg:px-10 mt-4 lg:mt-0">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-oswald font-bold mb-4">
              Pilih Bentuk Tubuh Kamu
            </h2>

            {isLoading ? (
              <div className="overflow-x-auto flex justify-center pb-4 animate-pulse">
                <div className="flex gap-4">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="h-32 w-16 bg-gray-300 rounded"></div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto flex justify-center items-center pb-4">
                <div className="flex justify-between items-center gap-x-7">
                  {allBodyTypes.map((type) => (
                    <div
                      key={type.id}
                      onClick={() => handleSelectBodyType(type.id)}
                      className="flex flex-col items-center cursor-pointer flex-shrink-0"
                    >
                      <Image
                        src={type.link_picture}
                        alt={type.name}
                        width={45}
                        height={130}
                        className="h-32 w-auto object-contain"
                      />
                      <div
                        className={`transition-opacity duration-300 ${selectedTypeId === type.id ? "opacity-100" : "opacity-0"
                          }`}
                      >
                        <div className="w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-b-8 border-b-black mt-2"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {isLoading || !selectedType ? (
              <div className="animate-pulse space-y-3 mt-6">
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                <div className="h-4 bg-gray-200 rounded w-full"></div>
                <div className="h-4 bg-gray-200 rounded w-5/6"></div>
              </div>
            ) : (
              <div className="mt-3 border p-3 rounded-lg flex flex-col h-[310px]">
                <h2 className="text-2xl font-bold font-oswald">
                  {selectedType.name}
                </h2>

                <p className="text-[#323232] font-poppins text-sm mt-2 mb-4 overflow-y-auto">
                  {selectedType.penjelasan_body_shape}
                </p>
                <div className="flex-1 overflow-y-auto">
                  <h3 className="font-bold text-[#323232] font-poppins mb-2">
                    Karakteristik
                  </h3>
                  <div className="space-y-2">
                    {selectedType.karakteristik
                      .split("-")
                      .filter((c) => c.trim() !== "")
                      .map((char, index) => (
                        <div
                          key={index}
                          className="flex text-xs lg:text-xl text-[#323232] font-poppins"
                        >
                          <span className="mr-2">•</span>
                          <span>{char.trim()}</span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}

            <div className="mt-6">
              <Button
                className="w-full h-14 bg-[#323232] text-[#f0f0f0] mb-10 rounded-xl py-3 font-bold hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={onNext}
                disabled={isLoading || !selectedType}
              >
                Selanjutnya
                <ChevronRight />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
